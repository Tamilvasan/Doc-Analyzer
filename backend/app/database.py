import os
import json
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.config import settings

# --- SQLITE / SQLALCHEMY SETUP ---
from sqlalchemy import create_engine, Column, String, Integer, DateTime, Text, Float, JSON
from sqlalchemy.orm import declarative_base, sessionmaker

Base = declarative_base()

class SQLUser(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True)
    username = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user")
    created_at = Column(DateTime, default=datetime.utcnow)

class SQLDocument(Base):
    __tablename__ = "documents"
    id = Column(String, primary_key=True)
    owner_id = Column(String, nullable=False)
    filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=False)
    size_bytes = Column(Integer, nullable=False)
    status = Column(String, default="uploaded")
    created_at = Column(DateTime, default=datetime.utcnow)

class SQLAnalysis(Base):
    __tablename__ = "analyses"
    id = Column(String, primary_key=True)
    document_id = Column(String, unique=True, nullable=False)
    owner_id = Column(String, nullable=False)
    summary = Column(Text, nullable=False)
    clauses = Column(JSON, nullable=False)  # Dictionary of ClauseItem
    risk_rating = Column(String, default="low")
    risk_explanation = Column(Text, default="")
    simplified_explanation = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

class SQLMessage(Base):
    __tablename__ = "messages"
    id = Column(String, primary_key=True)
    document_id = Column(String, nullable=False)
    user_id = Column(String, nullable=False)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    confidence_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)


# --- DATABASE ADAPTER CLASS ---
class DatabaseAdapter:
    def __init__(self):
        self.db_type = settings.DATABASE_TYPE.lower()
        if self.db_type == "mongodb":
            try:
                import motor.motor_asyncio
                self.mongo_client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGODB_URI)
                self.mongo_db = self.mongo_client[settings.MONGODB_DB_NAME]
                print(f"Connected to MongoDB database: {settings.MONGODB_DB_NAME}")
            except Exception as e:
                print(f"Failed to connect to MongoDB ({e}). Falling back to SQLite.")
                self.db_type = "sqlite"
                self._init_sqlite()
        else:
            self._init_sqlite()

    def _init_sqlite(self):
        db_path = settings.SQLITE_DB_PATH
        # Convert sqlite:///./file.db to standard formats if needed
        self.engine = create_engine(db_path, connect_args={"check_same_thread": False})
        Base.metadata.create_all(bind=self.engine)
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        print(f"Connected to SQLite database at: {db_path}")

    # --- USER OPERATIONS ---
    async def create_user(self, user_data: Dict[str, Any]) -> Dict[str, Any]:
        user_data = user_data.copy()
        user_data["id"] = str(uuid.uuid4())
        user_data["created_at"] = datetime.utcnow()
        
        if self.db_type == "mongodb":
            await self.mongo_db.users.insert_one(user_data)
            # Remove mongo internal _id
            user_data.pop("_id", None)
            return user_data
        else:
            session = self.SessionLocal()
            try:
                db_user = SQLUser(
                    id=user_data["id"],
                    username=user_data["username"],
                    email=user_data["email"],
                    hashed_password=user_data["hashed_password"],
                    role=user_data["role"],
                    created_at=user_data["created_at"]
                )
                session.add(db_user)
                session.commit()
                return user_data
            finally:
                session.close()

    async def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        if self.db_type == "mongodb":
            user = await self.mongo_db.users.find_one({"email": email})
            if user:
                user["id"] = user.get("id", str(user["_id"]))
                user.pop("_id", None)
            return user
        else:
            session = self.SessionLocal()
            try:
                db_user = session.query(SQLUser).filter(SQLUser.email == email).first()
                if db_user:
                    return {
                        "id": db_user.id,
                        "username": db_user.username,
                        "email": db_user.email,
                        "hashed_password": db_user.hashed_password,
                        "role": db_user.role,
                        "created_at": db_user.created_at
                    }
                return None
            finally:
                session.close()

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.db_type == "mongodb":
            user = await self.mongo_db.users.find_one({"id": user_id})
            if user:
                user.pop("_id", None)
            return user
        else:
            session = self.SessionLocal()
            try:
                db_user = session.query(SQLUser).filter(SQLUser.id == user_id).first()
                if db_user:
                    return {
                        "id": db_user.id,
                        "username": db_user.username,
                        "email": db_user.email,
                        "hashed_password": db_user.hashed_password,
                        "role": db_user.role,
                        "created_at": db_user.created_at
                    }
                return None
            finally:
                session.close()

    async def get_all_users(self) -> List[Dict[str, Any]]:
        if self.db_type == "mongodb":
            users = []
            async for u in self.mongo_db.users.find():
                u.pop("_id", None)
                users.append(u)
            return users
        else:
            session = self.SessionLocal()
            try:
                db_users = session.query(SQLUser).all()
                return [{
                    "id": u.id,
                    "username": u.username,
                    "email": u.email,
                    "hashed_password": u.hashed_password,
                    "role": u.role,
                    "created_at": u.created_at
                } for u in db_users]
            finally:
                session.close()

    async def update_user_role(self, user_id: str, role: str) -> bool:
        if self.db_type == "mongodb":
            result = await self.mongo_db.users.update_one({"id": user_id}, {"$set": {"role": role}})
            return result.modified_count > 0
        else:
            session = self.SessionLocal()
            try:
                db_user = session.query(SQLUser).filter(SQLUser.id == user_id).first()
                if db_user:
                    db_user.role = role
                    session.commit()
                    return True
                return False
            finally:
                session.close()

    async def delete_user(self, user_id: str) -> bool:
        if self.db_type == "mongodb":
            result = await self.mongo_db.users.delete_one({"id": user_id})
            return result.deleted_count > 0
        else:
            session = self.SessionLocal()
            try:
                db_user = session.query(SQLUser).filter(SQLUser.id == user_id).first()
                if db_user:
                    session.delete(db_user)
                    session.commit()
                    return True
                return False
            finally:
                session.close()

    # --- DOCUMENT OPERATIONS ---
    async def create_document(self, doc_data: Dict[str, Any]) -> Dict[str, Any]:
        doc_data = doc_data.copy()
        doc_data["id"] = str(uuid.uuid4())
        doc_data["created_at"] = datetime.utcnow()
        
        if self.db_type == "mongodb":
            await self.mongo_db.documents.insert_one(doc_data)
            doc_data.pop("_id", None)
            return doc_data
        else:
            session = self.SessionLocal()
            try:
                db_doc = SQLDocument(
                    id=doc_data["id"],
                    owner_id=doc_data["owner_id"],
                    filename=doc_data["filename"],
                    file_path=doc_data["file_path"],
                    file_type=doc_data["file_type"],
                    size_bytes=doc_data["size_bytes"],
                    status=doc_data["status"],
                    created_at=doc_data["created_at"]
                )
                session.add(db_doc)
                session.commit()
                return doc_data
            finally:
                session.close()

    async def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.db_type == "mongodb":
            doc = await self.mongo_db.documents.find_one({"id": doc_id})
            if doc:
                doc.pop("_id", None)
            return doc
        else:
            session = self.SessionLocal()
            try:
                d = session.query(SQLDocument).filter(SQLDocument.id == doc_id).first()
                if d:
                    return {
                        "id": d.id,
                        "owner_id": d.owner_id,
                        "filename": d.filename,
                        "file_path": d.file_path,
                        "file_type": d.file_type,
                        "size_bytes": d.size_bytes,
                        "status": d.status,
                        "created_at": d.created_at
                    }
                return None
            finally:
                session.close()

    async def get_user_documents(self, user_id: str) -> List[Dict[str, Any]]:
        if self.db_type == "mongodb":
            docs = []
            async for d in self.mongo_db.documents.find({"owner_id": user_id}):
                d.pop("_id", None)
                docs.append(d)
            return docs
        else:
            session = self.SessionLocal()
            try:
                db_docs = session.query(SQLDocument).filter(SQLDocument.owner_id == user_id).all()
                return [{
                    "id": d.id,
                    "owner_id": d.owner_id,
                    "filename": d.filename,
                    "file_path": d.file_path,
                    "file_type": d.file_type,
                    "size_bytes": d.size_bytes,
                    "status": d.status,
                    "created_at": d.created_at
                } for d in db_docs]
            finally:
                session.close()

    async def get_all_documents(self) -> List[Dict[str, Any]]:
        if self.db_type == "mongodb":
            docs = []
            async for d in self.mongo_db.documents.find():
                d.pop("_id", None)
                docs.append(d)
            return docs
        else:
            session = self.SessionLocal()
            try:
                db_docs = session.query(SQLDocument).all()
                return [{
                    "id": d.id,
                    "owner_id": d.owner_id,
                    "filename": d.filename,
                    "file_path": d.file_path,
                    "file_type": d.file_type,
                    "size_bytes": d.size_bytes,
                    "status": d.status,
                    "created_at": d.created_at
                } for d in db_docs]
            finally:
                session.close()

    async def update_document_status(self, doc_id: str, status: str) -> bool:
        if self.db_type == "mongodb":
            result = await self.mongo_db.documents.update_one({"id": doc_id}, {"$set": {"status": status}})
            return result.modified_count > 0
        else:
            session = self.SessionLocal()
            try:
                d = session.query(SQLDocument).filter(SQLDocument.id == doc_id).first()
                if d:
                    d.status = status
                    session.commit()
                    return True
                return False
            finally:
                session.close()

    async def delete_document(self, doc_id: str) -> bool:
        # Delete analysis and messages as well
        if self.db_type == "mongodb":
            await self.mongo_db.analyses.delete_one({"document_id": doc_id})
            await self.mongo_db.messages.delete_many({"document_id": doc_id})
            result = await self.mongo_db.documents.delete_one({"id": doc_id})
            return result.deleted_count > 0
        else:
            session = self.SessionLocal()
            try:
                db_doc = session.query(SQLDocument).filter(SQLDocument.id == doc_id).first()
                if db_doc:
                    session.query(SQLAnalysis).filter(SQLAnalysis.document_id == doc_id).delete()
                    session.query(SQLMessage).filter(SQLMessage.document_id == doc_id).delete()
                    session.delete(db_doc)
                    session.commit()
                    return True
                return False
            finally:
                session.close()

    # --- ANALYSIS OPERATIONS ---
    async def create_analysis(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        analysis_data = analysis_data.copy()
        analysis_data["id"] = str(uuid.uuid4())
        analysis_data["created_at"] = datetime.utcnow()
        
        if self.db_type == "mongodb":
            # Upsert by document_id
            await self.mongo_db.analyses.replace_one(
                {"document_id": analysis_data["document_id"]},
                analysis_data,
                upsert=True
            )
            analysis_data.pop("_id", None)
            return analysis_data
        else:
            session = self.SessionLocal()
            try:
                # Remove existing if any
                session.query(SQLAnalysis).filter(SQLAnalysis.document_id == analysis_data["document_id"]).delete()
                
                db_analysis = SQLAnalysis(
                    id=analysis_data["id"],
                    document_id=analysis_data["document_id"],
                    owner_id=analysis_data["owner_id"],
                    summary=analysis_data["summary"],
                    clauses=analysis_data["clauses"],
                    risk_rating=analysis_data["risk_rating"],
                    risk_explanation=analysis_data["risk_explanation"],
                    simplified_explanation=analysis_data["simplified_explanation"],
                    created_at=analysis_data["created_at"]
                )
                session.add(db_analysis)
                session.commit()
                return analysis_data
            finally:
                session.close()

    async def get_analysis_by_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.db_type == "mongodb":
            analysis = await self.mongo_db.analyses.find_one({"document_id": doc_id})
            if analysis:
                analysis.pop("_id", None)
            return analysis
        else:
            session = self.SessionLocal()
            try:
                a = session.query(SQLAnalysis).filter(SQLAnalysis.document_id == doc_id).first()
                if a:
                    return {
                        "id": a.id,
                        "document_id": a.document_id,
                        "owner_id": a.owner_id,
                        "summary": a.summary,
                        "clauses": a.clauses,
                        "risk_rating": a.risk_rating,
                        "risk_explanation": a.risk_explanation,
                        "simplified_explanation": a.simplified_explanation,
                        "created_at": a.created_at
                    }
                return None
            finally:
                session.close()

    # --- CHAT OPERATIONS ---
    async def create_message(self, message_data: Dict[str, Any]) -> Dict[str, Any]:
        message_data = message_data.copy()
        message_data["id"] = str(uuid.uuid4())
        message_data["created_at"] = datetime.utcnow()
        
        if self.db_type == "mongodb":
            await self.mongo_db.messages.insert_one(message_data)
            message_data.pop("_id", None)
            return message_data
        else:
            session = self.SessionLocal()
            try:
                db_msg = SQLMessage(
                    id=message_data["id"],
                    document_id=message_data["document_id"],
                    user_id=message_data["user_id"],
                    question=message_data["question"],
                    answer=message_data["answer"],
                    confidence_score=message_data["confidence_score"],
                    created_at=message_data["created_at"]
                )
                session.add(db_msg)
                session.commit()
                return message_data
            finally:
                session.close()

    async def get_chat_history(self, doc_id: str) -> List[Dict[str, Any]]:
        if self.db_type == "mongodb":
            msgs = []
            async for m in self.mongo_db.messages.find({"document_id": doc_id}).sort("created_at", 1):
                m.pop("_id", None)
                msgs.append(m)
            return msgs
        else:
            session = self.SessionLocal()
            try:
                db_msgs = session.query(SQLMessage).filter(SQLMessage.document_id == doc_id).order_by(SQLMessage.created_at.asc()).all()
                return [{
                    "id": m.id,
                    "document_id": m.document_id,
                    "user_id": m.user_id,
                    "question": m.question,
                    "answer": m.answer,
                    "confidence_score": m.confidence_score,
                    "created_at": m.created_at
                } for m in db_msgs]
            finally:
                session.close()

db = DatabaseAdapter()
