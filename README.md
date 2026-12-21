# NyayaSetu — Transparent Legal Help for India

A Python (FastAPI) + React (Vite) + Gemini API application that helps citizens in India:
1. **Describe their legal problem** in Hindi, Hinglish, English, or regional languages (with voice input).
2. **Draft standard legal documents** (Legal Notice, Rent Agreement, RTI Application, Affidavit).
3. **Compare & book verified lawyers** with published, fixed per-service pricing and per-hearing court rates.
4. **Check legal documents for red flags** (upload PDF/image/text for a plain-language summary).

## Local Setup

1. Copy `.env.example` to `.env` and add your Gemini API key:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install Python dependencies and run the backend:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r backend\requirements.txt
   uvicorn backend.main:app --reload --port 8080
   ```
3. In another terminal, install & run the frontend (or build it once into `frontend/dist`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Deploy to Google Cloud Run

```powershell
gcloud run deploy nyayasetu `
  --source . `
  --region asia-south1 `
  --allow-unauthenticated `
  --set-env-vars "GEMINI_API_KEY=<YOUR_GEMINI_API_KEY>"
```
