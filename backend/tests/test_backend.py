import os
import sys
import unittest
import json
import shutil
from fastapi.testclient import TestClient

# Add parent directory to path to allow imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import uuid
import glob

# Override environment variables for test isolation
db_id = uuid.uuid4().hex[:8]
os.environ["DATABASE_TYPE"] = "sqlite"
os.environ["SQLITE_DB_PATH"] = f"sqlite:///./test_legal_analyzer_{db_id}.db"
os.environ["LLM_PROVIDER"] = "mock"
os.environ["UPLOAD_DIR"] = "./test_uploads"
os.environ["FAISS_INDEX_DIR"] = "./test_faiss_index"

from app.main import app
from app.database import db

class TestLegalAnalyzer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.test_email = f"test_user_{db_id}@example.com" # unique email per run
        cls.test_pwd = "password123"
        cls.test_username = "test_lawyer"
        
        # Cleanup any existing test artifacts
        cls.cleanup()

    @classmethod
    def tearDownClass(cls):
        cls.cleanup()

    @classmethod
    def cleanup(cls):
        # Remove sqlite files matching pattern
        for f in glob.glob("test_legal_analyzer_*.db*"):
            try:
                os.remove(f)
            except Exception:
                pass
        # Remove folders
        for folder in ["./test_uploads", "./test_faiss_index"]:
            if os.path.exists(folder):
                shutil.rmtree(folder, ignore_errors=True)

    def test_01_register(self):
        payload = {
            "username": self.test_username,
            "email": self.test_email,
            "password": self.test_pwd
        }
        response = self.client.post("/api/auth/register", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["username"], self.test_username)
        self.assertEqual(data["email"], self.test_email)
        self.assertEqual(data["role"], "admin") # First registered user should become admin

    def test_02_login(self):
        payload = {
            "email": self.test_email,
            "password": self.test_pwd
        }
        response = self.client.post("/api/auth/login", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["email"], self.test_email)
        
        # Save token for subsequent tests
        self.__class__.token = data["access_token"]
        self.__class__.headers = {"Authorization": f"Bearer {data['access_token']}"}

    def test_03_get_profile(self):
        response = self.client.get("/api/auth/me", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["email"], self.test_email)

    def test_04_upload_and_analyze(self):
        test_doc_content = "This is a confidentiality clause. Confidential information shall not be shared. The term of agreement shall be 2 years. The payment fee is $500 monthly."
        test_doc_path = "test_doc.txt"
        with open(test_doc_path, "w", encoding="utf-8") as f:
            f.write(test_doc_content)

        try:
            # Test document upload
            with open(test_doc_path, "rb") as f:
                response = self.client.post(
                    "/api/documents/upload",
                    headers=self.headers,
                    files={"file": (test_doc_path, f, "text/plain")}
                )
            
            self.assertEqual(response.status_code, 200)
            doc_data = response.json()
            doc_id = doc_data["id"]
            self.assertEqual(doc_data["filename"], test_doc_path)
            
            # Since indexing is in a FastAPI background task, we run indexing directly for test reliability
            from app.services.document_processor import document_processor
            document_processor.process_and_index(doc_id, doc_data["file_path"], "txt")
            
            # Update status to completed manually to simulate background task completion
            import asyncio
            async def set_completed():
                await db.update_document_status(doc_id, "completed")
            asyncio.run(set_completed())

            # Verify document details endpoint
            response = self.client.get(f"/api/documents/{doc_id}", headers=self.headers)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["status"], "completed")

            # Run AI Legal Clause Analysis
            response = self.client.post(f"/api/analysis/{doc_id}/analyze", headers=self.headers)
            self.assertEqual(response.status_code, 200)
            analysis_data = response.json()
            self.assertIn("summary", analysis_data)
            self.assertEqual(analysis_data["risk_rating"], "medium") # Matches confidentiality keywords but no indemnity

            # Test Chatbot RAG
            chat_payload = {"document_id": doc_id, "question": "What is the duration of agreement?"}
            response = self.client.post(f"/api/analysis/{doc_id}/chat", headers=self.headers, json=chat_payload)
            self.assertEqual(response.status_code, 200)
            chat_data = response.json()
            self.assertIn("answer", chat_data)
            self.assertGreater(chat_data["confidence_score"], 0)

            # Test Admin Panel Stats (since test user is admin)
            response = self.client.get("/api/admin/stats", headers=self.headers)
            self.assertEqual(response.status_code, 200)
            stats = response.json()
            self.assertEqual(stats["total_documents"], 1)
            self.assertEqual(stats["total_users"], 1)

        finally:
            # Clean up temporary test file
            if os.path.exists(test_doc_path):
                os.remove(test_doc_path)

if __name__ == "__main__":
    unittest.main()
