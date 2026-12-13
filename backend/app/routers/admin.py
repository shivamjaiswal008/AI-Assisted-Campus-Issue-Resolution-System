"""Dashboard analytics, staff accounts, departments and notifications."""
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import ai
from ..database import get_db
from ..models import STATUSES, Complaint, Department, Notification, User
from ..schemas import DepartmentOut, NotificationOut, StaffIn, UserOut
from ..security import current_user, require
from .auth import create_user

router = APIRouter(prefix="/api", tags=["admin"])


@router.get("/meta")
def meta(db: Session = Depends(get_db), user: User = Depends(current_user)):
    departments = db.scalars(select(Department).order_by(Department.name)).all()
    return {"categories": list(ai.CATEGORIES), "statuses": STATUSES,
            "departments": [DepartmentOut.model_validate(d) for d in departments]}


@router.get("/staff", response_model=list[UserOut])
def list_staff(db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    return db.scalars(select(User).where(User.role == "staff").order_by(User.name)).all()


@router.post("/staff", response_model=UserOut, status_code=201)
def add_staff(data: StaffIn, db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    if not db.get(Department, data.department_id):
        raise HTTPException(422, "Unknown department")
    return create_user(db, data, "staff", data.department_id)

@router.post("/staff/{staff_id}/deactivate", response_model=UserOut)
def deactivate_staff(staff_id: int, db: Session = Depends(get_db),
                     admin: User = Depends(require("admin"))):
    staff = db.get(User, staff_id)
    if staff is None or staff.role != "staff":
        raise HTTPException(404, "Staff account not found")
    staff.is_active = False
    db.commit()
    db.refresh(staff)
    return staff


@router.post("/staff/{staff_id}/reactivate", response_model=UserOut)
def reactivate_staff(staff_id: int, db: Session = Depends(get_db),
                     admin: User = Depends(require("admin"))):
    staff = db.get(User, staff_id)
    if staff is None or staff.role != "staff":
        raise HTTPException(404, "Staff account not found")
    staff.is_active = True
    db.commit()
    db.refresh(staff)
    return staff


def _group(items) -> list[dict]:
    return [{"name": name, "count": count} for name, count in Counter(items).most_common()]


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    rows = db.scalars(select(Complaint)).all()
    done = [c for c in rows if c.status in ("Resolved", "Closed")]
    hours = [(c.resolved_at - c.created_at).total_seconds() / 3600 for c in done if c.resolved_at]
    repeated = Counter((c.category, c.location.strip().lower()) for c in rows)
    return {
        "total": len(rows),
        "pending": sum(c.status in ("Submitted", "Under Review") for c in rows),
        "ongoing": sum(c.status in ("Assigned", "In Progress") for c in rows),
        "resolved": len(done),
        "overdue": sum(c.overdue for c in rows if c.status not in ("Resolved", "Closed")),
        "avg_resolution_hours": round(sum(hours) / len(hours), 1) if hours else None,
        "within_sla_percent": round(100 * sum(not c.overdue for c in done) / len(done)) if done else None,
        "by_status": [{"name": s, "count": sum(c.status == s for c in rows)} for s in STATUSES],
        "by_department": _group(c.department.name if c.department else "Not assigned" for c in rows),
        "by_category": _group(c.category for c in rows),
        "by_location": _group(c.location for c in rows)[:6],
        "repeated": [{"category": cat, "location": loc.title(), "count": n}
                     for (cat, loc), n in repeated.most_common(6) if n > 1],
    }


@router.get("/notifications", response_model=list[NotificationOut])
def notifications(db: Session = Depends(get_db), user: User = Depends(current_user)):
    query = select(Notification).where(Notification.user_id == user.id)
    return db.scalars(query.order_by(Notification.id.desc()).limit(20)).all()


@router.post("/notifications/read", status_code=204)
def mark_read(db: Session = Depends(get_db), user: User = Depends(current_user)):
    db.execute(update(Notification).where(Notification.user_id == user.id).values(is_read=True))
    db.commit()
