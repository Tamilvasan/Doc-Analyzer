# API Documentation - LexiGuard AI

This document provides a reference for the REST API endpoints exposed by the LexiGuard AI backend.

---

## 🔒 Authentication Security Schema
All secured endpoints require authentication via a **Bearer Token** sent in the `Authorization` header:
`Authorization: Bearer <your-jwt-token>`

---

## 🔑 Authentication Endpoints (`/api/auth`)

### 1. Register User
* **URL:** `/api/auth/register`
* **Method:** `POST`
* **Auth Required:** No
* **Request Body (JSON):**
  ```json
  {
    "username": "legal_expert",
    "email": "user@company.com",
    "password": "secure_password_123"
  }
  ```
* **Success Response (200 OK):**
  ```json
  {
    "id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
    "username": "legal_expert",
    "email": "user@company.com",
    "role": "user",
    "created_at": "2026-06-12T09:30:14.123Z"
  }
  ```

### 2. Login User
* **URL:** `/api/auth/login`
* **Method:** `POST`
* **Auth Required:** No
* **Request Body (JSON):**
  ```json
  {
    "email": "user@company.com",
    "password": "secure_password_123"
  }
  ```
* **Success Response (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4ZmE4ZmI2Zi01YjhkLTR...",
    "token_type": "bearer",
    "user": {
      "id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
      "username": "legal_expert",
      "email": "user@company.com",
      "role": "user",
      "created_at": "2026-06-12T09:30:14.123Z"
    }
  }
  ```

### 3. Get Current User Profile
* **URL:** `/api/auth/me`
* **Method:** `GET`
* **Auth Required:** Yes
* **Success Response (200 OK):**
  ```json
  {
    "id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
    "username": "legal_expert",
    "email": "user@company.com",
    "role": "user",
    "created_at": "2026-06-12T09:30:14.123Z"
  }
  ```

---

## 📁 Document Management Endpoints (`/api/documents`)

### 1. Upload Legal Document
* **URL:** `/api/documents/upload`
* **Method:** `POST`
* **Auth Required:** Yes
* **Request Body:** `multipart/form-data` containing:
  - `file`: (binary input of `.pdf`, `.docx`, `.txt`)
* **Success Response (200 OK):**
  ```json
  {
    "id": "c1a9fbef-1234-5678-a901-b23456789abc",
    "filename": "nda_sample.pdf",
    "file_type": "pdf",
    "size_bytes": 102450,
    "status": "uploaded",
    "owner_id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
    "created_at": "2026-06-12T09:35:10.456Z"
  }
  ```

### 2. List User's Documents
* **URL:** `/api/documents/`
* **Method:** `GET`
* **Auth Required:** Yes
* **Success Response (200 OK):**
  ```json
  [
    {
      "id": "c1a9fbef-1234-5678-a901-b23456789abc",
      "filename": "nda_sample.pdf",
      "file_type": "pdf",
      "size_bytes": 102450,
      "status": "completed",
      "owner_id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
      "created_at": "2026-06-12T09:35:10.456Z"
    }
  ]
  ```

### 3. Delete Document
* **URL:** `/api/documents/{doc_id}`
* **Method:** `DELETE`
* **Auth Required:** Yes
* **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "message": "Document deleted successfully."
  }
  ```

---

## 🧠 Analysis & Chat (RAG) Endpoints (`/api/analysis`)

### 1. Trigger AI Legal Analysis
* **URL:** `/api/analysis/{doc_id}/analyze`
* **Method:** `POST`
* **Auth Required:** Yes
* **Success Response (200 OK):**
  ```json
  {
    "id": "df9bfa6f-a89d-4eef-b12a-89a1c2d3e4f5",
    "document_id": "c1a9fbef-1234-5678-a901-b23456789abc",
    "owner_id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
    "summary": "This is a Mutual Non-Disclosure Agreement establishing confidentiality...",
    "risk_rating": "medium",
    "risk_explanation": "Contains typical late interest fees for unpaid invoices...",
    "simplified_explanation": "This contract says you must keep shared details secret...",
    "clauses": {
      "Confidentiality": {
        "found": true,
        "text": "Receiving Party agrees to hold Confidential Information in confidence...",
        "summary": "Must hold information strictly secret.",
        "risk_level": "medium",
        "explanation": "Standard NDA clause with strict survival limits."
      }
    },
    "created_at": "2026-06-12T09:40:15.789Z"
  }
  ```

### 2. Query Document Chatbot (RAG)
* **URL:** `/api/analysis/{doc_id}/chat`
* **Method:** `POST`
* **Auth Required:** Yes
* **Request Body (JSON):**
  ```json
  {
    "document_id": "c1a9fbef-1234-5678-a901-b23456789abc",
    "question": "What is the notice period for termination?"
  }
  ```
* **Success Response (200 OK):**
  ```json
  {
    "id": "e9a0fcdb-1234-5678-a912-b23456789def",
    "document_id": "c1a9fbef-1234-5678-a901-b23456789abc",
    "user_id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
    "question": "What is the notice period for termination?",
    "answer": "The agreement can be terminated by either party upon thirty (30) days written notice.",
    "confidence_score": 88.5,
    "created_at": "2026-06-12T09:45:10.123Z"
  }
  ```

### 3. Fetch PDF Report
* **URL:** `/api/analysis/{doc_id}/report`
* **Method:** `GET`
* **Auth Required:** Yes
* **Success Response (200 OK):** Binary PDF Stream (`application/pdf`)

---

## 🛡️ Admin Oversight Endpoints (`/api/admin`)

### 1. List All Users & Doc Volumes
* **URL:** `/api/admin/users`
* **Method:** `GET`
* **Auth Required:** Yes (Admin Only)
* **Success Response (200 OK):**
  ```json
  [
    {
      "id": "8fa8fb6f-5b8d-4cde-a178-9e678391cb45",
      "username": "legal_expert",
      "email": "user@company.com",
      "role": "admin",
      "created_at": "2026-06-12T09:30:14.000Z",
      "document_count": 5
    }
  ]
  ```

### 2. Toggle User Role
* **URL:** `/api/admin/users/{user_id}/role`
* **Method:** `PUT`
* **Auth Required:** Yes (Admin Only)
* **Request Body (JSON):**
  ```json
  {
    "role": "admin"
  }
  ```
* **Success Response (200 OK):**
  ```json
  {
    "status": "success",
    "message": "User role updated to admin."
  }
  ```

### 3. Get System Statistics
* **URL:** `/api/admin/stats`
* **Method:** `GET`
* **Auth Required:** Yes (Admin Only)
* **Success Response (200 OK):**
  ```json
  {
    "total_users": 12,
    "total_documents": 48,
    "total_size_bytes": 12450890,
    "status_counts": {
      "uploaded": 2,
      "processing": 1,
      "completed": 43,
      "failed": 2
    },
    "type_counts": {
      "pdf": 32,
      "docx": 10,
      "txt": 6
    },
    "risk_counts": {
      "low": 24,
      "medium": 12,
      "high": 7
    }
  }
  ```
