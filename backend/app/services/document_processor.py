import os
import logging
from typing import List, Dict, Any
from pypdf import PdfReader
import docx2txt

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

from app.config import settings
from app.services.ocr_service import ocr_service

logger = logging.getLogger("document_processor")

class DocumentProcessor:
    def __init__(self):
        logger.info("Initializing embeddings model...")
        # Load HuggingFace embeddings. Using all-MiniLM-L6-v2 as it's lightweight (approx 90MB) and high performance.
        self.embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len
        )

    def extract_text(self, file_path: str, file_type: str) -> str:
        """Extract plain text from an uploaded document, including OCR fallback for scanned PDFs."""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found at path: {file_path}")

        text = ""
        file_type = file_type.lower()

        if file_type == "txt":
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()

        elif file_type == "docx":
            try:
                text = docx2txt.process(file_path)
            except Exception as e:
                logger.error(f"Error processing DOCX: {e}")
                raise RuntimeError(f"Could not read DOCX file: {e}")

        elif file_type == "pdf":
            try:
                reader = PdfReader(file_path)
                pages_text = []
                for page in reader.pages:
                    page_txt = page.extract_text()
                    if page_txt:
                        pages_text.append(page_txt)
                text = "\n\n".join(pages_text)
                
                # Check if PDF is scanned (little to no text extracted) and OCR is available
                if len(text.strip()) < 150 and ocr_service.is_available():
                    logger.info(f"PDF text content is extremely short ({len(text)} chars). Attempting OCR fallback...")
                    ocr_text = ocr_service.extract_text_from_scanned_pdf(file_path)
                    if len(ocr_text.strip()) > len(text.strip()):
                        text = ocr_text
                        logger.info("Successfully replaced text with OCR output.")
            except Exception as e:
                logger.error(f"Error processing PDF: {e}")
                raise RuntimeError(f"Could not read PDF file: {e}")
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        return text

    def process_and_index(self, doc_id: str, file_path: str, file_type: str) -> str:
        """Extract text, chunk it, embed it, and store in a local FAISS index."""
        # 1. Extract raw text
        text = self.extract_text(file_path, file_type)
        if not text.strip():
            raise ValueError("No text could be extracted from the document.")

        # 2. Chunk text
        chunks = self.text_splitter.split_text(text)
        if not chunks:
            raise ValueError("Document text could not be split into chunks.")

        # Prepare metadata for each chunk
        metadatas = [{"source": os.path.basename(file_path), "chunk_id": idx} for idx in range(len(chunks))]

        # 3. Create FAISS Vector Index
        logger.info(f"Creating FAISS index for document {doc_id} with {len(chunks)} chunks...")
        db = FAISS.from_texts(
            texts=chunks,
            embedding=self.embeddings,
            metadatas=metadatas
        )

        # 4. Save FAISS Index locally
        index_path = os.path.join(settings.FAISS_INDEX_DIR, doc_id)
        db.save_local(index_path)
        logger.info(f"FAISS index successfully saved to: {index_path}")
        
        return text

    def get_vector_store(self, doc_id: str) -> FAISS:
        """Load a saved FAISS index for a specific document."""
        index_path = os.path.join(settings.FAISS_INDEX_DIR, doc_id)
        if not os.path.exists(index_path):
            raise FileNotFoundError(f"FAISS index for document {doc_id} not found at {index_path}")
        
        return FAISS.load_local(
            index_path,
            self.embeddings,
            allow_dangerous_deserialization=True # Required for loading local untrusted pickles in LangChain
        )

    def similarity_search(self, doc_id: str, query: str, k: int = 4) -> List[Dict[str, Any]]:
        """Search the document's vector store for the top k most relevant chunks."""
        try:
            vector_store = self.get_vector_store(doc_id)
            docs = vector_store.similarity_search_with_score(query, k=k)
            
            results = []
            for doc, score in docs:
                results.append({
                    "page_content": doc.page_content,
                    "metadata": doc.metadata,
                    "score": float(score)  # Lower is closer for L2 distance in FAISS
                })
            return results
        except Exception as e:
            logger.error(f"Error in similarity search: {e}")
            return []

document_processor = DocumentProcessor()
