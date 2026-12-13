from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from .. import ai
from ..config import SLA_HOURS
from ..database import get_db
from ..models import Complaint, Department, Notification, StatusHistory, User, now
from ..schemas import (AssignIn, ComplaintDetail, ComplaintIn, ComplaintOut, DraftIn, ReviewIn,
                       StatusIn)
from ..security import current_user, require

router = APIRouter(prefix="/api/complaints", tags=["complaints"])

# (role, current status) -> statuses that role may move to
TRANSITIONS = {
    ("admin", "Submitted"): ["Under Review"],
    ("admin", "Resolved"): ["Closed", "In Progress"],
    ("staff", "Assigned"): ["In Progress"],
    ("staff", "In Progress"): ["Resolved"],
    ("student", "Resolved"): ["Closed", "In Progress"],
}


def open_complaints(db: Session, exclude_id: int | None = None) -> list[Complaint]:
    """Recent unresolved complaints, used for duplicate detection."""
    query = select(Complaint).where(Complaint.status.not_in(["Resolved", "Closed"]))
    if exclude_id:
        query = query.where(Complaint.id != exclude_id)
    return list(db.scalars(query.order_by(Complaint.id.desc()).limit(300)))


def to_dict(c: Complaint) -> dict:
    data = {f: getattr(c, f) for f in (
        "id", "title", "description", "location", "category", "priority", "status", "overdue",
        "created_at", "due_at", "resolved_at", "resolution_note", "assignee_id", "department_id")}
    data["student_name"] = c.student.name
    data["assignee_name"] = c.assignee.name if c.assignee else None
    data["department_name"] = c.department.name if c.department else None
    return data


def detail(db: Session, c: Complaint, user: User) -> dict:
    db.refresh(c)
    data = to_dict(c)
    data["history"] = [{"status": h.status, "note": h.note, "created_at": h.created_at,
                        "user_name": h.user.name} for h in c.history]
    data["next_statuses"] = TRANSITIONS.get((user.role, c.status), [])
    if user.role == "admin":  # similar complaints of other students: admin only
        data["ai"] = {**c.ai, "similar": ai.similar(
            f"{c.title}. {c.description}", c.location, open_complaints(db, c.id))}
    return data


def get_visible(db: Session, complaint_id: int, user: User) -> Complaint:
    c = db.get(Complaint, complaint_id)
    allowed = c and (user.role == "admin"
                     or (user.role == "student" and c.student_id == user.id)
                     or (user.role == "staff" and c.assignee_id == user.id))
    if not allowed:
        raise HTTPException(404, "Complaint not found")
    return c


def record(db: Session, c: Complaint, user: User, note: str, notify: set[int]):
    """Save a history row and notify the others involved."""
    db.add(StatusHistory(complaint_id=c.id, status=c.status, note=note, user_id=user.id))
    for user_id in notify - {user.id}:
        db.add(Notification(user_id=user_id, complaint_id=c.id,
                            message=f"#{c.id} {c.title[:80]}: {c.status}"))


def admin_ids(db: Session) -> set[int]:
    return set(db.scalars(select(User.id).where(User.role == "admin")))


@router.post("/suggest")
def preview_suggestion(data: DraftIn, db: Session = Depends(get_db),
                       user: User = Depends(require("student", "admin"))):
    """Suggestion shown while the student is typing the form."""
    result = ai.suggest(data.title, data.description, data.location, open_complaints(db))
    # students see only how many similar issues exist, not other people's text
    result["similar_count"] = len(result.pop("similar"))
    return result


@router.post("", response_model=ComplaintDetail, status_code=201)
def submit(data: ComplaintIn, db: Session = Depends(get_db),
           user: User = Depends(require("student"))):
    if data.category and data.category not in ai.CATEGORIES:
        raise HTTPException(422, "Unknown category")
    suggestion = ai.suggest(data.title, data.description, data.location, open_complaints(db))
    created = now()
    c = Complaint(
        title=data.title, description=data.description, location=data.location,
        category=data.category or suggestion["category"], priority=suggestion["priority"],
        student_id=user.id, ai=suggestion, created_at=created,
        due_at=created + timedelta(hours=SLA_HOURS[suggestion["priority"]]),
    )
    db.add(c)
    db.flush()  # gives c.id
    record(db, c, user, "Complaint submitted", admin_ids(db))
    db.commit()
    return detail(db, c, user)


@router.get("", response_model=list[ComplaintOut])
def list_complaints(status: str = "", q: str = "", overdue: bool = False,
                    db: Session = Depends(get_db), user: User = Depends(current_user)):
    query = select(Complaint).options(
        selectinload(Complaint.student), selectinload(Complaint.assignee),
        selectinload(Complaint.department))
    if user.role == "student":
        query = query.where(Complaint.student_id == user.id)
    elif user.role == "staff":
        query = query.where(Complaint.assignee_id == user.id)
    if status:
        query = query.where(Complaint.status == status)
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.where(or_(Complaint.title.ilike(like), Complaint.location.ilike(like),
                                Complaint.category.ilike(like)))
    rows = db.scalars(query.order_by(Complaint.id.desc())).all()
    return [to_dict(c) for c in rows if c.overdue or not overdue]


@router.get("/{complaint_id}", response_model=ComplaintDetail)
def get_one(complaint_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    return detail(db, get_visible(db, complaint_id, user), user)


@router.patch("/{complaint_id}/review", response_model=ComplaintDetail)
def review(complaint_id: int, data: ReviewIn, db: Session = Depends(get_db),
           user: User = Depends(require("admin"))):
    """Admin accepts or edits the AI suggestion and sets the final priority."""
    c = get_visible(db, complaint_id, user)
    if c.status in ("Resolved", "Closed"):
        raise HTTPException(409, "This complaint is already resolved")
    if data.category not in ai.CATEGORIES:
        raise HTTPException(422, "Unknown category")
    c.category, c.location = data.category, data.location
    if data.priority != c.priority:
        c.priority = data.priority
        c.due_at = c.created_at + timedelta(hours=SLA_HOURS[data.priority])
    if c.status == "Submitted":
        c.status = "Under Review"
    record(db, c, user, f"Reviewed: {c.category}, {c.priority} priority", {c.student_id})
    db.commit()
    return detail(db, c, user)


@router.patch("/{complaint_id}/assign", response_model=ComplaintDetail)
def assign(complaint_id: int, data: AssignIn, db: Session = Depends(get_db),
           user: User = Depends(require("admin"))):
    c = get_visible(db, complaint_id, user)
    if c.status in ("Resolved", "Closed"):
        raise HTTPException(409, "This complaint is already resolved")
    department = db.get(Department, data.department_id)
    staff = db.get(User, data.assignee_id)
    if not department or not staff or staff.role != "staff" or not staff.is_active or staff.department_id != department.id:
        raise HTTPException(422, "Choose a staff member of the selected department")
    c.department_id, c.assignee_id, c.status = department.id, staff.id, "Assigned"
    record(db, c, user, f"Assigned to {staff.name} ({department.name})", {c.student_id, staff.id})
    db.commit()
    return detail(db, c, user)


@router.patch("/{complaint_id}/status", response_model=ComplaintDetail)
def change_status(complaint_id: int, data: StatusIn, db: Session = Depends(get_db),
                  user: User = Depends(current_user)):
    c = get_visible(db, complaint_id, user)
    if data.status not in TRANSITIONS.get((user.role, c.status), []):
        raise HTTPException(409, f"Cannot change status from {c.status} to {data.status}")
    reopening = c.status == "Resolved" and data.status == "In Progress"
    if data.status == "Resolved" and len(data.note) < 5:
        raise HTTPException(422, "Write what work was done before marking it resolved")
    if reopening and len(data.note) < 5:
        raise HTTPException(422, "Write why the complaint is being reopened")
    c.status = data.status
    if data.status == "Resolved":
        c.resolved_at, c.resolution_note = now(), data.note
    elif reopening:
        c.resolved_at, c.resolution_note = None, None
    others = {c.student_id} | ({c.assignee_id} if c.assignee_id else set())
    if data.status in ("Resolved", "Closed") or reopening:
        others |= admin_ids(db)
    record(db, c, user, data.note, others)
    db.commit()
    return detail(db, c, user)
