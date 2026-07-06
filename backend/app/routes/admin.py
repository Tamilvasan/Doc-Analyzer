import os
import shutil
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from app.routes.auth import get_admin_user
from app.database import db
from app.config import settings

logger = logging.getLogger("admin_routes")
router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/users")
async def list_users(admin: dict = Depends(get_admin_user)):
    users = await db.get_all_users()
    docs = await db.get_all_documents()
    
    # Map document counts to users
    user_doc_counts = {}
    for doc in docs:
        o_id = doc["owner_id"]
        user_doc_counts[o_id] = user_doc_counts.get(o_id, 0) + 1
        
    user_list = []
    for user in users:
        user_list.append({
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "role": user["role"],
            "created_at": user["created_at"],
            "document_count": user_doc_counts.get(user["id"], 0)
        })
    return user_list


@router.put("/users/{user_id}/role")
async def update_role(user_id: str, payload: dict, admin: dict = Depends(get_admin_user)):
    new_role = payload.get("role")
    if new_role not in ["user", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Supported roles: user, admin"
        )
    
    # Prevent self-demotion
    if user_id == admin["id"] and new_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot demote themselves."
        )

    updated = await db.update_user_role(user_id, new_role)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
    return {"status": "success", "message": f"User role updated to {new_role}."}


@router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(get_admin_user)):
    if user_id == admin["id"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot delete their own accounts."
        )
        
    user = await db.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    # Get user documents and delete them
    docs = await db.get_user_documents(user_id)
    for doc in docs:
        # Delete file
        if os.path.exists(doc["file_path"]):
            try:
                os.remove(doc["file_path"])
            except Exception as e:
                logger.error(f"Error deleting user file: {e}")
                
        # Delete vector database
        index_path = os.path.join(settings.FAISS_INDEX_DIR, doc["id"])
        if os.path.exists(index_path):
            try:
                shutil.rmtree(index_path)
            except Exception as e:
                logger.error(f"Error deleting user FAISS index: {e}")
                
        # Clear document from DB
        await db.delete_document(doc["id"])
        
    # Delete clean upload directories for user
    user_upload_dir = os.path.join(settings.UPLOAD_DIR, user_id)
    if os.path.exists(user_upload_dir):
        try:
            shutil.rmtree(user_upload_dir)
        except Exception as e:
            logger.error(f"Error removing user uploads folder: {e}")

    deleted = await db.delete_user(user_id)
    return {"status": "success", "message": "User and all associated documents deleted successfully."}


@router.get("/documents")
async def list_all_documents(admin: dict = Depends(get_admin_user)):
    docs = await db.get_all_documents()
    users = await db.get_all_users()
    
    # Map user IDs to usernames
    user_map = {u["id"]: u["username"] for u in users}
    
    detailed_docs = []
    for d in docs:
        detailed_docs.append({
            "id": d["id"],
            "owner_id": d["owner_id"],
            "owner_name": user_map.get(d["owner_id"], "Unknown User"),
            "filename": d["filename"],
            "file_type": d["file_type"],
            "size_bytes": d["size_bytes"],
            "status": d["status"],
            "created_at": d["created_at"]
        })
    # Sort by date
    detailed_docs.sort(key=lambda x: x.get("created_at"), reverse=True)
    return detailed_docs


@router.get("/stats")
async def get_system_stats(admin: dict = Depends(get_admin_user)):
    users = await db.get_all_users()
    docs = await db.get_all_documents()
    
    total_users = len(users)
    total_docs = len(docs)
    
    # Calculate file size stats
    total_size = sum(doc.get("size_bytes", 0) for doc in docs)
    
    # Document status counts
    status_counts = {"uploaded": 0, "processing": 0, "completed": 0, "failed": 0}
    for doc in docs:
        status_counts[doc["status"]] = status_counts.get(doc["status"], 0) + 1
        
    # Document type counts
    type_counts = {"pdf": 0, "docx": 0, "txt": 0}
    for doc in docs:
        ftype = doc["file_type"].lower()
        type_counts[ftype] = type_counts.get(ftype, 0) + 1

    # Analyze risk configurations across analyses
    risk_counts = {"low": 0, "medium": 0, "high": 0}
    for doc in docs:
        analysis = await db.get_analysis_by_document(doc["id"])
        if analysis:
            rating = analysis.get("risk_rating", "low").lower()
            risk_counts[rating] = risk_counts.get(rating, 0) + 1
            
    return {
        "total_users": total_users,
        "total_documents": total_docs,
        "total_size_bytes": total_size,
        "status_counts": status_counts,
        "type_counts": type_counts,
        "risk_counts": risk_counts
    }
