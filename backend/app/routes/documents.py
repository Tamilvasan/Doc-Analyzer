import os
import shutil
import logging
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status, BackgroundTasks
from app.routes.auth import get_current_user
from app.database import db
from app.config import settings
from app.services.document_processor import document_processor

logger = logging.getLogger("document_routes")
router = APIRouter(prefix="/api/documents", tags=["documents"])

async def process_document_background(doc_id: str, file_path: str, file_type: str):
    """Background task to extract text, chunk, and index the document in FAISS."""
    try:
        await db.update_document_status(doc_id, "processing")
        logger.info(f"Starting background processing for document {doc_id}...")
        
        # This will extract text, chunk, construct and save FAISS index
        document_processor.process_and_index(doc_id, file_path, file_type)
        
        await db.update_document_status(doc_id, "completed")
        logger.info(f"Background processing for document {doc_id} completed successfully.")
    except Exception as e:
        logger.error(f"Error in background processing of document {doc_id}: {e}")
        await db.update_document_status(doc_id, "failed")


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    # Validate extension
    filename = file.filename
    ext = filename.split(".")[-1].lower()
    if ext not in ["pdf", "docx", "txt"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Only PDF, DOCX, and TXT files are allowed."
        )

    # Save file
    doc_id_temp = "temp_" + filename # just a placeholder, real id created in DB
    user_upload_dir = os.path.join(settings.UPLOAD_DIR, current_user["id"])
    os.makedirs(user_upload_dir, exist_ok=True)
    
    # Store to check file size limit (e.g. 15MB)
    file_path = os.path.join(user_upload_dir, filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        logger.error(f"Failed to save uploaded file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save document on server."
        )

    size_bytes = os.path.getsize(file_path)

    # Create document record in database
    doc_dict = {
        "owner_id": current_user["id"],
        "filename": filename,
        "file_path": file_path,
        "file_type": ext,
        "size_bytes": size_bytes,
        "status": "uploaded"
    }
    
    try:
        created_doc = await db.create_document(doc_dict)
        # Update path to use the real document ID if we want, or just keep it user-based. User-based is fine.
        
        # Enqueue background processing
        background_tasks.add_task(
            process_document_background,
            created_doc["id"],
            file_path,
            ext
        )
        
        return created_doc
    except Exception as e:
        # Cleanup file if DB insert failed
        if os.path.exists(file_path):
            os.remove(file_path)
        logger.error(f"Failed to register document in DB: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to register document: {e}"
        )


@router.get("/")
async def list_documents(current_user: dict = Depends(get_current_user)):
    docs = await db.get_user_documents(current_user["id"])
    # Sort by created_at descending
    docs.sort(key=lambda x: x.get("created_at"), reverse=True)
    return docs


@router.get("/{doc_id}")
async def get_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this document."
        )
    return doc


@router.delete("/{doc_id}")
async def delete_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this document."
        )

    # 1. Delete source file
    if os.path.exists(doc["file_path"]):
        try:
            os.remove(doc["file_path"])
        except Exception as e:
            logger.error(f"Error removing source file: {e}")

    # 2. Delete FAISS index directory
    index_path = os.path.join(settings.FAISS_INDEX_DIR, doc_id)
    if os.path.exists(index_path):
        try:
            shutil.rmtree(index_path)
        except Exception as e:
            logger.error(f"Error removing FAISS index: {e}")

    # 3. Delete from DB (this cleans up DB references to analyses and messages too)
    deleted = await db.delete_document(doc_id)
    return {"status": "success", "message": "Document deleted successfully."}
