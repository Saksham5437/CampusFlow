import os
from fastapi.testclient import TestClient

os.environ["JWT_SECRET"] = "test-secret-with-more-than-32-characters"
from app.main import app

client = TestClient(app)

def login(email="admin@campusflow.local", password="CampusFlow123!"):
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}

def test_health_is_public():
    assert client.get("/api/health").json()["status"] == "healthy"

def test_project_api_requires_authentication():
    assert client.get("/api/campusflow/projects").status_code == 401

def test_authenticated_task_report_is_available():
    headers = login()
    response = client.get("/api/campusflow/reports/tasks.csv", headers=headers)
    assert response.status_code == 200
    assert "title" in response.text

def test_task_lifecycle_and_partial_update():
    headers = login()
    created = client.post("/api/campusflow/tasks", json={"title": "Verify task update", "owner": "AK", "due": "Dec 14", "status": "Todo", "priority": "High"}, headers=headers)
    assert created.status_code == 201
    task_id = created.json()["id"]

    # Partial update (only status) must succeed
    patched = client.patch(f"/api/campusflow/tasks/{task_id}", json={"status": "In progress"}, headers=headers)
    assert patched.status_code == 200
    assert patched.json()["status"] == "In progress"
    assert patched.json()["title"] == "Verify task update"

    # Subtask, comment, dependency, file upload validation
    sub = client.post(f"/api/campusflow/tasks/{task_id}/subtasks", json={"title": "Sub 1"}, headers=headers)
    assert sub.status_code == 201
    comment = client.post(f"/api/campusflow/tasks/{task_id}/comments", json={"body": "Looks good"}, headers=headers)
    assert comment.status_code == 201
    bad_file = client.post(f"/api/campusflow/tasks/{task_id}/files", files={"file": ("evil.exe", b"mz", "application/octet-stream")}, headers=headers)
    assert bad_file.status_code == 422
    good_file = client.post(f"/api/campusflow/tasks/{task_id}/files", files={"file": ("notes.txt", b"hello", "text/plain")}, headers=headers)
    assert good_file.status_code == 201

    deleted = client.delete(f"/api/campusflow/tasks/{task_id}", headers=headers)
    assert deleted.status_code == 204

def test_project_crud_and_role_permissions():
    admin_headers = login()
    faculty_headers = login("faculty@campusflow.local", "Faculty123!")

    # Faculty cannot access admin overview
    assert client.get("/api/campusflow/admin/overview", headers=faculty_headers).status_code == 403

    # Create, update, detail, delete project
    proj = client.post("/api/campusflow/projects", json={"name": "Test Capstone", "description": "Smoke project", "status": "On track", "target_date": "2026-12-20"}, headers=admin_headers)
    assert proj.status_code == 201
    pid = proj.json()["id"]

    upd = client.patch(f"/api/campusflow/projects/{pid}", json={"status": "Needs attention"}, headers=admin_headers)
    assert upd.status_code == 200
    assert upd.json()["status"] == "Needs attention"

    detail = client.get(f"/api/campusflow/projects/{pid}/detail", headers=faculty_headers)
    assert detail.status_code == 200
    assert detail.json()["project"]["description"] == "Smoke project"

    # Reports summary & CSVs
    assert client.get("/api/campusflow/reports/summary", headers=admin_headers).status_code == 200
    assert client.get("/api/campusflow/reports/projects.csv", headers=admin_headers).status_code == 200
    assert client.get("/api/campusflow/reports/weekly-progress.csv", headers=admin_headers).status_code == 200
    assert client.get("/api/campusflow/reports/faculty-evaluations.csv", headers=admin_headers).status_code == 200

    assert client.delete(f"/api/campusflow/projects/{pid}", headers=admin_headers).status_code == 204
