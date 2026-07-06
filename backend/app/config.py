import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    # App Settings
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    GRADIO_PORT: int = 8080

    # JWT Security Settings
    SECRET_KEY: str = "dev_secret_key_for_legal_analyzer_1234567890_security"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # Database Configuration ('mongodb' or 'sqlite')
    DATABASE_TYPE: str = "sqlite"
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "legal_analyzer"
    SQLITE_DB_PATH: str = "sqlite:///./legal_analyzer.db"

    # AI / LLM Configuration ('ollama', 'gemini', 'groq', 'huggingface', 'mock')
    LLM_PROVIDER: str = "mock"
    OLLAMA_API_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "gemma2:2b"

    # API Keys for Cloud LLMs
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.1-8b-instant"
    HF_API_TOKEN: str = ""

    # Directory Settings
    UPLOAD_DIR: str = "./uploads"
    FAISS_INDEX_DIR: str = "./faiss_index"

    # OCR Settings
    OCR_ENABLED: bool = True

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.FAISS_INDEX_DIR, exist_ok=True)
