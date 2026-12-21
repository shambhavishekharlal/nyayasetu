"""FastAPI backend for NyayaSetu: Transparent Legal Help for India."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Dict, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.gemini_service import analyze_document, draft_document, triage_problem
from backend.lawyers_data import SERVICE_CATALOG, create_booking, list_lawyers

app = FastAPI(
    title="NyayaSetu API",
    description="Transparent legal help for India: regional-language intake, AI drafting, red-flag checks, and fixed-price lawyers.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_UPLOAD_MIMES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
    "text/plain",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


class TriageRequest(BaseModel):
    problem_text: str = Field(..., min_length=5, max_length=4000)
    preferred_language: str = "Auto-detect"


class DraftRequest(BaseModel):
    document_type: str = Field(..., min_length=2, max_length=100)
    answers: Dict[str, str]
    language: str = "English"


class BookingRequest(BaseModel):
    lawyer_id: str
    service_id: str
    client_name: str = Field(..., min_length=2, max_length=100)
    client_phone: str = Field(..., min_length=6, max_length=20)
    notes: str = ""


@app.get("/api/health")
def health_check() -> Dict[str, object]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return {
        "status": "ok",
        "gemini_configured": bool(api_key and api_key != "your_gemini_api_key_here"),
    }


@app.post("/api/triage")
def api_triage(payload: TriageRequest):
    try:
        return triage_problem(
            problem_text=payload.problem_text,
            preferred_language=payload.preferred_language,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gemini triage failed: {exc}") from exc


@app.post("/api/draft")
def api_draft(payload: DraftRequest):
    try:
        return draft_document(
            document_type=payload.document_type,
            answers=payload.answers,
            language=payload.language,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Document drafting failed: {exc}") from exc


@app.post("/api/analyze-document")
async def api_analyze_document(
    file: Optional[UploadFile] = File(default=None),
    pasted_text: Optional[str] = Form(default=None),
    language: str = Form(default="English"),
):
    if not file and (not pasted_text or not pasted_text.strip()):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF/image/text file or paste document text to analyze.",
        )

    file_bytes: Optional[bytes] = None
    mime_type: Optional[str] = None
    extracted_text = pasted_text or ""

    if file:
        mime_type = file.content_type or "application/octet-stream"
        if mime_type not in ALLOWED_UPLOAD_MIMES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{mime_type}'. Upload PDF, PNG, JPG, WEBP, or TXT.",
            )
        file_bytes = await file.read()
        if len(file_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=400, detail="File exceeds 10 MB limit.")
        if mime_type == "text/plain":
            extracted_text = f"{extracted_text}\n{file_bytes.decode('utf-8', errors='replace')}".strip()
            file_bytes = None
            mime_type = None

    try:
        return analyze_document(
            file_bytes=file_bytes,
            mime_type=mime_type,
            pasted_text=extracted_text,
            language=language,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Document analysis failed: {exc}") from exc


@app.get("/api/services")
def api_services():
    return {"services": SERVICE_CATALOG}


@app.get("/api/lawyers")
def api_lawyers(
    service: Optional[str] = None,
    language: Optional[str] = None,
    city: Optional[str] = None,
):
    return {"lawyers": list_lawyers(service=service, language=language, city=city)}


@app.post("/api/bookings")
def api_create_booking(payload: BookingRequest):
    booking = create_booking(
        lawyer_id=payload.lawyer_id,
        service_id=payload.service_id,
        client_name=payload.client_name,
        client_phone=payload.client_phone,
        notes=payload.notes,
    )
    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Selected lawyer or fixed-price service was not found.",
        )
    return booking


# Serve built React frontend in production (Cloud Run)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        root = FRONTEND_DIST.resolve()
        candidate = (root / full_path).resolve()
        if candidate.is_relative_to(root) and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(root / "index.html")
