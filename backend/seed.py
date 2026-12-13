"""Creates the database, tables and demo data.

    python seed.py           # safe to run again, never deletes anything
    python seed.py --reset   # DELETES all data and loads fresh demo data
"""
import sys
from datetime import timedelta

from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url

from app import ai
from app.config import DATABASE_URL, SLA_HOURS
from app.database import Base, SessionLocal, engine
from app.models import Complaint, Department, StatusHistory, User, now
from app.security import hash_password

PASSWORD = "Campus@123"  # demo accounts only


def ensure_database():
    url = make_url(DATABASE_URL)
    if not url.drivername.startswith("postgresql"):
        return
    server = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with server.connect() as conn:
        exists = conn.scalar(text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": url.database})
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
            print(f"Database '{url.database}' created")
    server.dispose()


# title, description, location, student index, age in hours, stage
SAMPLES = [
    ("Fan not working in classroom", "Two ceiling fans are not working since Monday.", "Room 204", 0, 100, "Closed"),
    ("Fans stopped working", "The ceiling fan is not working and the room is very hot.", "Room 204", 1, 50, "Assigned"),
    ("Switch board sparking", "The switch board near the door is sparking when turned on.", "Lab 3", 1, 8, "Submitted"),
    ("Washroom is very dirty", "The first floor washroom is not cleaned and smells bad.", "Block A", 0, 80, "In Progress"),
    ("No drinking water", "The water cooler is not working, there is no water on this floor.", "Block B", 1, 30, "Resolved"),
    ("Wi-Fi not connecting", "Wi-Fi shows connected but internet does not work in library.", "Library", 0, 20, "Under Review"),
    ("Broken chairs", "Several chairs are broken and cannot be used by students.", "Room 108", 1, 200, "Closed"),
    ("Projector not working", "Projector shows a blank screen during lectures.", "Room 204", 0, 5, "Submitted"),
]
ORDER = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Closed"]


def main():
    ensure_database()
    if "--reset" in sys.argv:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(User).limit(1)):
            print("Data already present. Use 'python seed.py --reset' to start again.")
            return
        departments = {n: Department(name=n) for n in dict.fromkeys(ai.CATEGORIES.values())}
        db.add_all(departments.values())
        db.flush()

        def user(name, email, role, dept=None):
            u = User(name=name, email=email, role=role, password_hash=hash_password(PASSWORD),
                     department_id=departments[dept].id if dept else None)
            db.add(u)
            return u

        admin = user("Campus Admin", "admin@campus.edu", "admin")
        students = [user("Demo Student", "student@campus.edu", "student"),
                    user("Second Student", "student2@campus.edu", "student")]
        staff = {
            d: user(f"{d.split()[0]} Staff", f"{slug}@campus.edu", "staff", d)
            for d, slug in zip(departments, ["electrical", "carpentry", "housekeeping", "plumbing", "it", "general"])
        }
        db.flush()

        for title, desc, location, who, age, stage in SAMPLES:
            s = ai.suggest(title, desc, location, [])
            created = now() - timedelta(hours=age)
            c = Complaint(title=title, description=desc, location=location, category=s["category"],
                          priority=s["priority"], status=stage, student_id=students[who].id, ai=s,
                          created_at=created, due_at=created + timedelta(hours=SLA_HOURS[s["priority"]]))
            worker = staff[s["department"]]
            step = ORDER.index(stage)
            if step >= 2:
                c.department_id, c.assignee_id = worker.department_id, worker.id
            if step >= 4:
                c.resolved_at = created + timedelta(hours=min(age * 0.6, 40))
                c.resolution_note = "Checked and repaired."
            db.add(c)
            db.flush()
            for i in range(step + 1):
                actor = students[who] if i == 0 else admin if i in (1, 2, 5) else worker
                db.add(StatusHistory(complaint_id=c.id, status=ORDER[i], user_id=actor.id,
                                     created_at=created + timedelta(minutes=20 * i)))
        db.commit()
    print(f"Demo data loaded. Password for every demo account: {PASSWORD}")


if __name__ == "__main__":
    main()
