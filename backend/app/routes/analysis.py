import os
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from app.routes.auth import get_current_user
from app.database import db
from app.config import settings
from app.services.ai_analyzer import ai_analyzer
from app.services.document_processor import document_processor
from app.services.pdf_exporter import PDFExporter
from app.models import MessageBase, MessageResponse

logger = logging.getLogger("analysis_routes")
router = APIRouter(prefix="/api/analysis", tags=["analysis"])

@router.post("/{doc_id}/analyze")
async def analyze_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    # Fetch document
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    
    if doc["status"] != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Document is not ready for analysis. Current status: {doc['status']}"
        )

    try:
        # Load raw text from document processor
        # We can extract text again or cache it. Re-extracting text from the file is simple and robust
        text = document_processor.extract_text(doc["file_path"], doc["file_type"])
        
        # Trigger LLM analysis
        logger.info(f"Running AI legal analysis for document {doc_id}...")
        analysis_dict = ai_analyzer.analyze_document(text)
        
        # Save analysis in database
        analysis_db_data = {
            "document_id": doc_id,
            "owner_id": current_user["id"],
            "summary": analysis_dict["summary"],
            "clauses": analysis_dict["clauses"],
            "risk_rating": analysis_dict["risk_rating"],
            "risk_explanation": analysis_dict.get("risk_explanation", ""),
            "simplified_explanation": analysis_dict.get("simplified_explanation", "")
        }
        
        saved_analysis = await db.create_analysis(analysis_db_data)
        return saved_analysis
    except Exception as e:
        logger.error(f"Error during AI document analysis: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Analysis failed: {e}"
        )


@router.get("/{doc_id}")
async def get_analysis(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    analysis = await db.get_analysis_by_document(doc_id)
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document analysis not found. Please trigger analysis first."
        )
    return analysis


@router.post("/{doc_id}/chat", response_model=MessageResponse)
async def chat_document(doc_id: str, message: MessageBase, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    if doc["status"] != "completed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Document is not indexed.")

    try:
        # Get answer from RAG
        logger.info(f"Answering query for doc {doc_id}: '{message.question}'")
        qa_result = ai_analyzer.answer_question(doc_id, message.question)
        
        # Save message in DB
        msg_dict = {
            "document_id": doc_id,
            "user_id": current_user["id"],
            "question": message.question,
            "answer": qa_result["answer"],
            "confidence_score": qa_result["confidence_score"]
        }
        
        saved_msg = await db.create_message(msg_dict)
        return saved_msg
    except Exception as e:
        logger.error(f"Error in document QA: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Chat failed: {e}"
        )


@router.get("/{doc_id}/chat-history")
async def get_chat_history(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    history = await db.get_chat_history(doc_id)
    return history


@router.get("/{doc_id}/report")
async def export_report(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    
    if doc["owner_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    analysis = await db.get_analysis_by_document(doc_id)
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Document analysis not found. Please analyze the document first to export a report."
        )

    # Path to save report
    report_filename = f"Analysis_Report_{doc_id}.pdf"
    report_dir = os.path.join(settings.UPLOAD_DIR, current_user["id"], "reports")
    os.makedirs(report_dir, exist_ok=True)
    report_path = os.path.join(report_dir, report_filename)

    try:
        PDFExporter.generate_report(doc["filename"], doc, analysis, report_path)
        return FileResponse(
            report_path,
            media_type="application/pdf",
            filename=f"Legal_Analysis_{os.path.splitext(doc['filename'])[0]}.pdf"
        )
    except Exception as e:
        logger.error(f"Failed to generate report PDF: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate PDF report: {e}"
        )
