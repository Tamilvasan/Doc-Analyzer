import uvicorn
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import gradio as gr

from app.config import settings
from app.routes import auth, documents, analysis, admin
from app.gradio_app import build_gradio_interface

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler()]
)
logger = logging.getLogger("main")

# Initialize FastAPI App
app = FastAPI(
    title="AI-Powered Legal Document Analyzer API",
    description="Backend service providing JWT authentication, legal document text extraction, FAISS vector indexing, and AI summarization/RAG QA.",
    version="1.0.0"
)

# Configure CORS Middleware
# Allow React frontend (Vite defaults to http://localhost:5173) to call endpoints
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, change this to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(analysis.router)
app.include_router(admin.router)

# Health Check Route
@app.get("/api/health", tags=["healthcheck"])
def health_check():
    return {
        "status": "healthy",
        "database": settings.DATABASE_TYPE,
        "llm_provider": settings.LLM_PROVIDER,
        "ocr_enabled": settings.OCR_ENABLED
    }

# Mount Gradio Interface
try:
    gradio_demo = build_gradio_interface()
    app = gr.mount_gradio_app(app, gradio_demo, path="/testing-panel")
    logger.info("Gradio AI testing panel successfully mounted at /testing-panel")
except Exception as e:
    logger.error(f"Failed to mount Gradio app: {e}")

if __name__ == "__main__":
    logger.info(f"Starting Legal Document Analyzer API server on {settings.HOST}:{settings.PORT}")
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
