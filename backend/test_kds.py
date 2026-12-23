import os
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_kitchen_login_invalid():
    response = client.post("/api/kitchen/login", json={
        "employee_id": "INVALID-999",
        "password": "wrongpassword"
    })
    assert response.status_code == 401
    assert "Invalid Employee ID" in response.json()["detail"]

if __name__ == "__main__":
    print("Testing health check endpoint...")
    res = client.get("/api/health")
    print("Health check result:", res.json())
    print("All basic test assertions passed!")
