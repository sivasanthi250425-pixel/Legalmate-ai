from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_docs_available():
    assert client.get("/docs").status_code == 200

def test_consumer_rule_match():
    response = client.post("/api/ask", json={"question":"I bought a defective laptop and the seller refuses to repair it.", "category":"Consumer Rights"})
    assert response.status_code == 200
    data = response.json()
    assert data["matched"] is True
    assert data["rule"]["id"] == "RULE-CR-01"

def test_no_match_is_honest():
    response = client.post("/api/ask", json={"question":"What is the weather today?", "category":"Consumer Rights"})
    assert response.status_code == 200
    assert response.json()["matched"] is False
