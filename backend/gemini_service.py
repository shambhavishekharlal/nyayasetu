"""Gemini API integration for NyayaSetu legal intake, drafting, and red-flag review."""

from __future__ import annotations

from functools import lru_cache
import json
import os
import time
from typing import Any, Dict

from google import genai
from google.genai import errors, types

def _get_model() -> str:
    return os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash-lite"

LEGAL_DISCLAIMER = (
    "AI-generated information and drafts are for general guidance only and do not "
    "constitute formal legal advice. Consult a verified lawyer before filing or signing "
    "for high-stakes matters."
)


@lru_cache(maxsize=2)
def _cached_client(api_key: str) -> genai.Client:
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=25000),
    )


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Set it in .env locally or as a Cloud Run environment variable."
        )
    return _cached_client(api_key)


def _parse_json_response(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return json.loads(cleaned)


def _generate_json(contents: Any) -> Dict[str, Any]:
    """Call Gemini with JSON output, retrying briefly or falling back on transient 503 errors."""
    client = _get_client()
    primary = _get_model()
    candidates = [primary]
    if primary != "gemini-3.5-flash":
        candidates.append("gemini-3.5-flash")

    last_exc: Exception | None = None
    for idx, model_name in enumerate(candidates):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )
            return _parse_json_response(response.text)
        except (errors.ServerError, TimeoutError, OSError) as exc:
            last_exc = exc
            if idx < len(candidates) - 1:
                time.sleep(1.0)
                continue
            raise
    if last_exc:
        raise last_exc
    raise RuntimeError("No Gemini model available")


def triage_problem(problem_text: str, preferred_language: str = "Auto-detect") -> Dict[str, Any]:
    """Identify the Indian legal matter and explain next steps simply in the user's language."""
    prompt = f"""
You are NyayaSetu, a transparent legal help assistant for citizens in India.
A user described their legal problem below.
Preferred response language: {preferred_language} (if "Auto-detect", reply in the same language/script the user used—e.g. Hindi, Hinglish, Marathi, Tamil, Bengali, or English).

User's description:
\"\"\"{problem_text}\"\"\"

Respond ONLY with valid JSON matching this exact schema:
{{
  "detected_language": "string",
  "matter_category": "one of: Rent Dispute | Consumer Complaint | Legal Notice | RTI Application | Affidavit | Employment Dispute | Other",
  "recommended_service_id": "one of: legal_notice | rent_agreement | rti_application | affidavit | consumer_complaint",
  "recommended_document": "short name of the document to draft",
  "plain_summary": "2-3 simple sentences explaining what this matter is under Indian law",
  "step_by_step_process": ["step 1", "step 2", "step 3"],
  "typical_cost_note": "short note on typical fixed-fee range in INR",
  "urgency_level": "Low | Medium | High",
  "extracted_draft_fields": {{
    "comment": "object of key->string values extracted from the user's description to pre-fill the recommended document form (leave unmentioned fields as empty strings): for legal_notice use keys [sender_name, sender_address, recipient_name, recipient_address, issue_summary, demand]; for rent_agreement use [landlord_name, tenant_name, property_address, monthly_rent, security_deposit, duration_months]; for rti_application use [applicant_name, applicant_address, department, subject, questions]; for affidavit use [deponent_name, father_or_spouse, age_and_address, purpose, facts]; for consumer_complaint use [complainant, opposite_party, purchase, problem, relief]"
  }},
  "disclaimer": "{LEGAL_DISCLAIMER}"
}}
"""
    return _generate_json(prompt)


def draft_document(
    document_type: str,
    answers: Dict[str, str],
    language: str = "English",
) -> Dict[str, Any]:
    """Draft a standard Indian legal document from guided Q&A answers."""
    formatted_answers = "\n".join(f"- {k}: {v}" for k, v in answers.items() if v.strip())
    prompt = f"""
You are NyayaSetu, drafting a clear, standard Indian legal document template.
Document type: {document_type}
Output language: {language}

User details:
{formatted_answers}

Respond ONLY with valid JSON matching this exact schema:
{{
  "title": "Document title",
  "document_text": "Complete formatted legal document with clear placeholders like [DATE] or [SIGNATURE] only where information was not provided",
  "review_checklist": ["item 1 to verify before signing/sending", "item 2", "item 3"],
  "disclaimer": "{LEGAL_DISCLAIMER}"
}}
"""
    return _generate_json(prompt)


def analyze_document(
    file_bytes: bytes | None = None,
    mime_type: str | None = None,
    pasted_text: str | None = None,
    language: str = "English",
) -> Dict[str, Any]:
    """Summarize an uploaded/pasted legal document in plain language and highlight red flags."""
    instruction = f"""
You are NyayaSetu, reviewing an Indian legal document for a citizen.
Output language: {language}.
Read the document carefully, summarize it in plain everyday language, and highlight any risky, one-sided, or missing clauses ("red flags").

Respond ONLY with valid JSON matching this exact schema:
{{
  "document_kind": "e.g. Rental Agreement, Employment Offer, Legal Notice, Loan Agreement",
  "plain_language_summary": "3-5 clear sentences explaining what this document commits the user to",
  "key_obligations": ["obligation 1", "obligation 2", "obligation 3"],
  "red_flags": [
    {{
      "severity": "High | Medium | Low",
      "clause_or_issue": "short title of the issue",
      "explanation": "why this is risky or unfair in plain language",
      "suggested_action": "what to ask or change before signing"
    }}
  ],
  "overall_risk": "Low | Medium | High",
  "disclaimer": "{LEGAL_DISCLAIMER}"
}}
"""
    contents: list[Any] = [instruction]
    if file_bytes and mime_type:
        contents.append(types.Part.from_bytes(data=file_bytes, mime_type=mime_type))
    if pasted_text and pasted_text.strip():
        contents.append(f"Document text:\n\"\"\"{pasted_text.strip()}\"\"\"")

    return _generate_json(contents)
