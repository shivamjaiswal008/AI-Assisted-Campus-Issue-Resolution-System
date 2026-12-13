"""Run:  python -m pytest   (uses a temporary SQLite file, not your PostgreSQL data)"""
import os
import tempfile

os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["GEMINI_API_KEY"] = ""

import pytest
from fastapi.testclient import TestClient

from app import ai
from app.main import app
import seed

PASSWORD = seed.PASSWORD


@pytest.fixture(scope="module")
def client():
    seed.main()
    with TestClient(app) as c:
        yield c


def login(client, email):
    r = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.mark.parametrize("text,category", [
    ("Tube light is broken", "Electrical"),
    ("Tap is leaking water continuously", "Water Supply"),
    ("Internet very slow on wifi", "Wi-Fi / Network"),
    ("Garbage dustbin overflowing", "Cleanliness"),
    ("Bench is damaged", "Furniture"),
    ("qwerty zzz", "Other"),
])
def test_category(text, category):
    assert ai.classify(text)[0] == category


def test_priority():
    assert ai.priority("wire is sparking")[0] == "Urgent"
    assert ai.priority("no water since morning")[0] == "High"
    assert ai.priority("chair is old")[0] == "Medium"


def test_full_workflow(client):
    student = login(client, "student@campus.edu")
    admin = login(client, "admin@campus.edu")
    staff = login(client, "electrical@campus.edu")

    r = client.post("/api/complaints", headers=student, json={
        "title": "Tube light broken", "description": "The tube light is broken and not working.",
        "location": "Room 301"})
    assert r.status_code == 201, r.text
    cid = r.json()["id"]
    assert r.json()["category"] == "Electrical" and r.json()["ai"] is None

    url = f"/api/complaints/{cid}"
    r = client.patch(f"{url}/review", headers=admin, json={
        "category": "Electrical", "priority": "High", "location": "Room 301"})
    assert r.json()["status"] == "Under Review"

    member = next(s for s in client.get("/api/staff", headers=admin).json()
                  if s["email"] == "electrical@campus.edu")
    r = client.patch(f"{url}/assign", headers=admin, json={
        "department_id": member["department"]["id"], "assignee_id": member["id"]})
    assert r.json()["status"] == "Assigned", r.text

    assert client.patch(f"{url}/status", headers=staff, json={"status": "In Progress"}).status_code == 200
    # resolving needs a note
    assert client.patch(f"{url}/status", headers=staff, json={"status": "Resolved"}).status_code == 422
    r = client.patch(f"{url}/status", headers=staff,
                     json={"status": "Resolved", "note": "Replaced the tube light"})
    assert r.json()["status"] == "Resolved"
    r = client.patch(f"{url}/status", headers=student, json={"status": "Closed"})
    assert r.json()["status"] == "Closed" and len(r.json()["history"]) == 6
    assert client.get("/api/notifications", headers=student).json()


def test_access_control(client):
    student = login(client, "student@campus.edu")
    other = login(client, "student2@campus.edu")
    staff = login(client, "plumbing@campus.edu")
    mine = client.get("/api/complaints", headers=student).json()[0]["id"]
    assert client.get(f"/api/complaints/{mine}", headers=other).status_code == 404
    assert client.get(f"/api/complaints/{mine}", headers=staff).status_code == 404
    assert client.get("/api/analytics", headers=student).status_code == 403
    assert client.get("/api/complaints").status_code == 401
    assert client.patch(f"/api/complaints/{mine}/status", headers=student,
                        json={"status": "Resolved", "note": "done done"}).status_code == 409


def test_register_is_always_student(client):
    r = client.post("/api/auth/register", json={
        "name": "New User", "email": "new@campus.edu", "password": "Passw0rd!!", "role": "admin"})
    assert r.status_code == 201 and r.json()["user"]["role"] == "student"


def test_duplicate_and_analytics(client):
    student = login(client, "student@campus.edu")
    admin = login(client, "admin@campus.edu")
    r = client.post("/api/complaints/suggest", headers=student, json={
        "title": "Ceiling fan not working", "description": "Fan is not working, very hot room.",
        "location": "Room 204"})
    assert r.json()["similar_count"] >= 1 and "similar" not in r.json()
    a = client.get("/api/analytics", headers=admin).json()
    assert a["total"] >= 8 and a["repeated"] and a["overdue"] >= 1

def test_staff_deactivate_reactivate(client):
    admin = login(client, "admin@campus.edu")
    staff_token = login(client, "electrical@campus.edu")
    student = login(client, "student@campus.edu")

    member = next(s for s in client.get("/api/staff", headers=admin).json()
                  if s["email"] == "electrical@campus.edu")
    staff_id = member["id"]
    department_id = member["department"]["id"]

    assert member["is_active"] is True

    # A student must not be allowed to deactivate staff.
    assert client.post(
        f"/api/staff/{staff_id}/deactivate", headers=student
    ).status_code == 403

    # Admin deactivates the staff account.
    r = client.post(f"/api/staff/{staff_id}/deactivate", headers=admin)
    assert r.status_code == 200, r.text
    assert r.json()["is_active"] is False

    # Deactivated staff cannot log in or use an already-issued token.
    r = client.post("/api/auth/login", json={
        "email": "electrical@campus.edu", "password": PASSWORD
    })
    assert r.status_code == 403

    assert client.get(
        "/api/complaints", headers=staff_token
    ).status_code == 403

    # Inactive staff cannot receive a new complaint assignment.
    r = client.post("/api/complaints", headers=student, json={
        "title": "Electrical switch not working",
        "description": "The electrical switch in the classroom is not working.",
        "location": "Room 405"
    })
    assert r.status_code == 201, r.text
    complaint_id = r.json()["id"]

    r = client.patch(f"/api/complaints/{complaint_id}/assign",
                     headers=admin, json={
                         "department_id": department_id,
                         "assignee_id": staff_id
                     })
    assert r.status_code == 422

    # A student must not be allowed to reactivate staff.
    assert client.post(
        f"/api/staff/{staff_id}/reactivate", headers=student
    ).status_code == 403

    # Admin reactivates the same account.
    r = client.post(f"/api/staff/{staff_id}/reactivate", headers=admin)
    assert r.status_code == 200, r.text
    assert r.json()["is_active"] is True

    # The same staff account can log in again.
    r = client.post("/api/auth/login", json={
        "email": "electrical@campus.edu", "password": PASSWORD
    })
    assert r.status_code == 200, r.text