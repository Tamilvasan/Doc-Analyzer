# LexiGuard AI - Legal Document Analyzer

LexiGuard AI is a full-stack, portfolio-grade AI-powered Legal Document Analyzer application. The system allows users to upload legal contracts (PDF, DOCX, TXT), parse text with optional OCR fallback, chunk and index sections into a FAISS Vector Database, audit legal liabilities (extracting key clauses), and query documents interactively using Retrieval-Augmented Generation (RAG) and voice controls.

---

## 🚀 Key Features

1. **User Authentication System:** Registration, secure JWT login, and profile tracking.
2. **Document Upload Hub:** Drag-and-drop workspace supporting PDF, DOCX, and TXT files, with auto-polling file processing trackers.
3. **OCR Text Engine:** Integrated Tesseract OCR fallback for scanned contracts and images.
4. **Cognitive Legal Auditing:** Automated AI extraction of key clauses:
   - Terms & Conditions
   - Confidentiality Covenants
   - Payment Terms & Late Interest
   - Termination Notices & Cure Periods
   - Liability Ceilings & Indemnity Covenants
5. **Layperson Simplifier:** Simplifies convoluted legal terminology into simple layperson explanations.
6. **RAG QA Chatbot:** Interactive chat window powered by FAISS vector similarity searches.
7. **Integrated Audio features:** Fully client-side Text-to-Speech (read answers aloud) and Speech-to-Text (microphone question input).
8. **Structured Reports:** Dynamic, styled PDF report generation (Page X of Y headers/footers) using ReportLab.
9. **Admin Panel:** Global oversight of system metrics, storage tracking, and user authority logs.
10. **Developer Sandbox:** Embedded Gradio testing dashboard for debugging model responses.

---

## 🛠️ Technology Stack

* **Frontend:** React.js, Vite, Tailwind CSS, Lucide Icons, Recharts, Axios.
* **Backend:** Python, FastAPI, Uvicorn, Pydantic, SQLAlchemy.
* **Database:** SQLite (Default developer fallback) or MongoDB (Production configuration).
* **Vector Store:** FAISS (Facebook AI Similarity Search) CPU.
* **Embeddings:** Hugging Face sentence-transformers (`all-MiniLM-L6-v2` - 90MB CPU-optimized).
* **AI Models:** Local Ollama (Gemma2, Llama3) or cloud REST APIs (Gemini, Groq, Hugging Face).

---

## 📂 Project Structure

```
doc analyzer/
├── backend/
│   ├── app/
│   │   ├── auth/
│   │   │   ├── __init__.py
│   │   │   └── jwt.py               # Token encoding/decoding, password hashing
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── admin.py             # User logs, doc lists, and stats
│   │   │   ├── analysis.py          # Summaries, RAG chat, and PDF reports
│   │   │   ├── auth.py              # User signup, log in, profiles
│   │   │   └── documents.py         # File uploads, storage, delete routes
│   │   ├── services/
│   │   │   ├── ai_analyzer.py       # Ollama/Gemini/Groq prompts & Mock fallbacks
│   │   │   ├── document_processor.py# Text extraction, LangChain splitters, FAISS
│   │   │   ├── ocr_service.py       # Tesseract OCR integrations
│   │   │   └── pdf_exporter.py      # ReportLab PDF builders
│   │   ├── __init__.py
│   │   ├── config.py                # Environment configs
│   │   ├── database.py              # SQLite / MongoDB adapters
│   │   ├── gradio_app.py            # Gradio Blocks sandbox UI
│   │   ├── main.py                  # FastAPI server entry point
│   │   └── models.py                # Pydantic serialization models
│   ├── uploads/                     # Uploaded source files
│   ├── faiss_index/                 # Document vector chunks
│   ├── tests/
│   │   └── test_backend.py          # Automated integration tests
│   ├── requirements.txt             # Python packages
│   └── .env                         # Local configs
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Sidebar.jsx          # App navigation & Dark Mode toggle
│   │   ├── context/
│   │   │   └── auth_context.jsx     # Session cache and auth wrappers
│   │   ├── pages/
│   │   │   ├── admin_page.jsx       # Admin dashboard & Recharts
│   │   │   ├── dashboard_page.jsx   # Drag-and-drop uploads & table lists
│   │   │   ├── document_detail_page.jsx # Dual-pane analysis & RAG chatbot
│   │   │   ├── landing_page.jsx     # Animated promotional splash
│   │   │   ├── login_page.jsx       # Access form
│   │   │   └── register_page.jsx    # Signup form
│   │   ├── services/
│   │   │   └── api.js               # Axios client
│   │   ├── App.css
│   │   ├── App.jsx                  # React Router configs & Guards
│   │   ├── index.css                # Tailwind layers & Glassmorphism
│   │   └── main.jsx
│   ├── index.html                   # HTML entrypoint
│   ├── package.json                 # Node modules
│   ├── postcss.config.js
│   └── tailwind.config.js           # Theme settings & animations
├── dataset/                         # Sample legal agreements
│   ├── nda_sample.txt
│   ├── service_agreement.txt
│   └── lease_agreement.txt
└── README.md
```

---

## ⚙️ Quick Start Setup

### Step 1: Clone & Configure Backend
1. Open terminal in `backend/` directory:
   ```bash
   cd backend
   ```
2. Create python virtual environment:
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```
3. Install package requirements:
   ```bash
   pip install -r requirements.txt
   ```
4. Define your environment keys in `.env` (copying from `.env.example`). If you wish to test with no API keys, leave settings at default (`LLM_PROVIDER=mock`, `DATABASE_TYPE=sqlite`).

5. Run FastAPI backend server:
   ```bash
   python app/main.py
   ```
   FastAPI will start at `http://localhost:8000`. The Gradio AI Testing Sandbox will mount at `http://localhost:8000/testing-panel`.

### Step 2: Configure & Run Frontend
1. Open a new terminal in `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
   React will boot at `http://localhost:5173`.

---

## 🧪 Running Integration Tests
To verify the full API endpoints and database integrity programmatically, run:
```bash
cd backend
python tests/test_backend.py
```
This isolates tests using a temporary test SQLite database and cleans up mock upload folders on exit.
