from pydantic import BaseModel, Field, EmailStr
from typing import List, Dict, Any, Optional
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    role: str = "user"  # "user" or "admin"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserInDB(UserBase):
    id: str
    hashed_password: str
    created_at: datetime

class UserResponse(UserBase):
    id: str
    created_at: datetime

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None

# Document Schemas
class DocumentBase(BaseModel):
    filename: str
    file_type: str  # "pdf", "docx", "txt"
    size_bytes: int
    status: str = "uploaded"  # "uploaded", "processing", "completed", "failed"

class DocumentInDB(DocumentBase):
    id: str
    owner_id: str
    file_path: str
    created_at: datetime

class DocumentResponse(DocumentBase):
    id: str
    owner_id: str
    created_at: datetime

# Analysis Schemas
class ClauseItem(BaseModel):
    found: bool = False
    text: str = ""
    summary: str = ""
    risk_level: str = "low"  # "low", "medium", "high"
    explanation: str = ""

class AnalysisBase(BaseModel):
    document_id: str
    summary: str
    clauses: Dict[str, ClauseItem] = {}  # Keys: Terms_Conditions, Confidentiality, Payment_Terms, Termination, Liability, etc.
    risk_rating: str = "low"  # "low", "medium", "high"
    risk_explanation: str = ""
    simplified_explanation: str = ""

class AnalysisInDB(AnalysisBase):
    id: str
    owner_id: str
    created_at: datetime

class AnalysisResponse(AnalysisBase):
    id: str
    owner_id: str
    created_at: datetime

# Chat Schemas
class MessageBase(BaseModel):
    document_id: Optional[str] = None
    question: str

class MessageInDB(MessageBase):
    id: str
    user_id: str
    answer: str
    confidence_score: float
    created_at: datetime

class MessageResponse(MessageInDB):
    pass

# Dashboard Stats Schemas
class DashboardStats(BaseModel):
    total_documents: int
    processed_documents: int
    failed_documents: int
    risk_counts: Dict[str, int]  # e.g. {"low": X, "medium": Y, "high": Z}
    type_counts: Dict[str, int]  # e.g. {"pdf": X, "docx": Y, "txt": Z}
    recent_documents: List[DocumentResponse]
