import os
import logging
from app.config import settings

logger = logging.getLogger("ocr_service")

# Try to import pytesseract and PIL
try:
    import pytesseract
    from PIL import Image
    import pdf2image # optional, we'll try to use it if available
    TESSERACT_AVAILABLE = True
except ImportError:
    TESSERACT_AVAILABLE = False

class OCRService:
    def __init__(self):
        self.enabled = settings.OCR_ENABLED and TESSERACT_AVAILABLE
        if self.enabled:
            # Check if tesseract path is configured in environment, otherwise default to system path
            tess_path = os.getenv("TESSERACT_CMD")
            if tess_path:
                pytesseract.pytesseract.tesseract_cmd = tess_path
            
            # Simple check to see if tesseract is executable
            try:
                pytesseract.get_tesseract_version()
                logger.info("Tesseract OCR is initialized successfully.")
            except Exception as e:
                logger.warning(f"Tesseract OCR binary not found or not in PATH: {e}. OCR features will fall back gracefully.")
                self.enabled = False

    def is_available(self) -> bool:
        return self.enabled

    def extract_text_from_image(self, image_path: str) -> str:
        """Extract text from an image file using OCR."""
        if not self.enabled:
            logger.warning("OCR is requested but not enabled/available. Returning empty text.")
            return ""
        
        try:
            img = Image.open(image_path)
            text = pytesseract.image_to_string(img)
            return text
        except Exception as e:
            logger.error(f"Error extracting text via OCR: {e}")
            return ""

    def extract_text_from_scanned_pdf(self, pdf_path: str) -> str:
        """Extract text from a scanned PDF by converting pages to images first."""
        if not self.enabled:
            return ""
        
        try:
            # Try to convert PDF pages to images. Requires pdf2image and poppler.
            from pdf2image import convert_from_path
            pages = convert_from_path(pdf_path, dpi=200)
            text_content = []
            for i, page in enumerate(pages):
                logger.info(f"OCRing page {i+1}/{len(pages)}")
                page_text = pytesseract.image_to_string(page)
                text_content.append(page_text)
            return "\n\n".join(text_content)
        except Exception as e:
            logger.error(f"Error during scanned PDF OCR: {e}. Ensure pdf2image and poppler are installed.")
            return ""

ocr_service = OCRService()
