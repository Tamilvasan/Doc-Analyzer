# Deployment Guide - LexiGuard AI

This guide outlines steps for deploying the LexiGuard AI stack to cloud services, configuring production databases (MongoDB Atlas), and managing environment variables.

---

## 💾 1. Database Setup: MongoDB Atlas (Free Tier)

For production, SQLite is not suitable due to ephemeral storage on hosts like Render. Setup MongoDB:

1. Sign up for a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new project and build a **M1 Free Tier Cluster** in your preferred region.
3. Under **Database Access**, create a user with read/write credentials.
4. Under **Network Access**, whitelist your hosting provider's IP or click **Allow Access from Anywhere** (`0.0.0.0/0`) for dynamic platforms like Render.
5. In your cluster dashboard, click **Connect** -> **Drivers** -> Copy your Connection String:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
6. Save this connection string; you will use it as the `MONGODB_URI` environment variable.

---

## 🐍 2. Backend Deployment: Render (Web Service)

Render is ideal for deploying Python APIs.

### Setup Steps
1. Push your codebase to a GitHub repository.
2. Log in to your [Render Dashboard](https://dashboard.render.com/) and click **New** -> **Web Service**.
3. Connect your GitHub repository.
4. Configure the service:
   - **Name:** `lexiguard-backend`
   - **Environment:** `Python`
   - **Region:** Choose closest to your DB.
   - **Branch:** `main` (or active development branch)
   - **Root Directory:** `backend` (Critical: sets context to the backend folder)
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Click **Advanced** to add Environment Variables:
   - `DATABASE_TYPE` = `mongodb`
   - `MONGODB_URI` = *(your MongoDB Atlas URI connection string)*
   - `MONGODB_DB_NAME` = `legal_analyzer`
   - `SECRET_KEY` = *(generate a secure random 32-character hex key)*
   - `LLM_PROVIDER` = `gemini` (or `groq`, `huggingface`)
   - `GEMINI_API_KEY` = *(your Google Gemini API Key)*
   - `OCR_ENABLED` = `false` *(recommended to disable on Render's free tier as Tesseract is not installed by default unless added via a custom Dockerfile)*
6. Click **Create Web Service**. Render will build and deploy the service. Note down the public URL (e.g. `https://lexiguard-backend.onrender.com`).

---

## ⚛️ 3. Frontend Deployment: Vercel

Vercel is the recommended hosting service for Vite-React web applications.

### Setup Steps
1. Log in to [Vercel](https://vercel.com/) using your GitHub account.
2. Click **Add New** -> **Project**.
3. Import your GitHub repository.
4. Configure Project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` (Critical: sets context to the frontend folder)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Expand the **Environment Variables** accordion and add:
   - `VITE_API_URL` = *(Your Render backend web service URL, e.g. `https://lexiguard-backend.onrender.com`)*
6. Click **Deploy**. Vercel will install dependencies, build the production bundle, and deploy the application.

---

## 🔧 Production Environment Checklist

Ensure the following changes are configured in production:

1. **Disable CORS Wildcard:**
   In `backend/app/main.py`, instead of:
   ```python
   allow_origins=["*"]
   ```
   Specify the exact URL of your deployed Vercel frontend:
   ```python
   allow_origins=["https://your-app-name.vercel.app"]
   ```
2. **FAISS Local Cache Warning:**
   The backend saves FAISS vector database indexes locally in the `faiss_index/` directory. On platforms like Render Free Tier, the filesystem is **ephemeral** (wiped on restart). 
   - *For simple production deployments:* If the host restarts, users simply need to upload their files again to rebuild the vector search index.
   - *For permanent production deployments:* Replace the local FAISS directories by connecting to a cloud Vector DB provider like **Pinecone** or **Milvus**, or mount a persistent disk storage volume to `/faiss_index` on Render.
