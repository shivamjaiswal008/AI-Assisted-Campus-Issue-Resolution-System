"""Request and response shapes (validation happens here)."""
from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, PlainSerializer, StringConstraints

# Times are stored as UTC; send them with "Z" so the browser shows local time.
UtcTime = Annotated[datetime, PlainSerializer(lambda d: d.replace(tzinfo=timezone.utc).isoformat())]

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=150)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=2000)]
Location = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]

Priority = Literal["Low", "Medium", "High", "Urgent"]
Status = Literal["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Closed"]


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RegisterIn(BaseModel):
    name: Name
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=100)


class StaffIn(RegisterIn):
    department_id: int


class DepartmentOut(Out):
    id: int
    name: str


class UserOut(Out):
    id: int
    name: str
    email: str
    role: str
    is_active: bool
    department: DepartmentOut | None = None


class TokenOut(BaseModel):
    token: str
    user: UserOut


class DraftIn(BaseModel):
    title: Title
    description: Description
    location: str = Field(default="", max_length=150)


class ComplaintIn(BaseModel):
    title: Title
    description: Description
    location: Location
    category: str | None = None  # empty = use the AI suggestion


class ReviewIn(BaseModel):
    category: str
    priority: Priority
    location: Location


class AssignIn(BaseModel):
    department_id: int
    assignee_id: int


class StatusIn(BaseModel):
    status: Status
    note: Note = ""


class HistoryOut(Out):
    status: str
    note: str
    created_at: UtcTime
    user_name: str


class ComplaintOut(Out):
    id: int
    title: str
    description: str
    location: str
    category: str
    priority: str
    status: str
    overdue: bool
    created_at: UtcTime
    due_at: UtcTime
    resolved_at: UtcTime | None
    resolution_note: str | None
    student_name: str
    assignee_id: int | None
    assignee_name: str | None
    department_id: int | None
    department_name: str | None


class ComplaintDetail(ComplaintOut):
    history: list[HistoryOut]
    ai: dict | None = None  # filled only for admins
    next_statuses: list[str] = []


class NotificationOut(Out):
    id: int
    complaint_id: int
    message: str
    is_read: bool
    created_at: UtcTime
