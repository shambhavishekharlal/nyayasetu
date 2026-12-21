"""Seeded verified Indian lawyers with fixed, published per-service pricing."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List, Optional
import uuid

SERVICE_CATALOG: List[Dict[str, str]] = [
    {"id": "legal_notice", "label": "Legal Notice", "typical_range": "₹1,200 – ₹2,000"},
    {"id": "rent_agreement", "label": "Rent Agreement", "typical_range": "₹800 – ₹1,500"},
    {"id": "rti_application", "label": "RTI Application", "typical_range": "₹500 – ₹1,000"},
    {"id": "affidavit", "label": "Affidavit", "typical_range": "₹400 – ₹900"},
    {"id": "consumer_complaint", "label": "Consumer Complaint", "typical_range": "₹2,500 – ₹4,500"},
]

LAWYERS: List[Dict] = [
    {
        "id": "adv-ananya-sharma",
        "name": "Adv. Ananya Sharma",
        "bar_council_id": "D/4821/2017",
        "city": "New Delhi",
        "experience_years": 8,
        "languages": ["Hindi", "English"],
        "specialties": ["Rent & Tenancy", "Consumer Disputes", "Legal Notices"],
        "verified": True,
        "rating": 4.9,
        "reviews_count": 142,
        "services": {
            "legal_notice": 1500,
            "rent_agreement": 1000,
            "consumer_complaint": 3000,
            "affidavit": 600,
        },
        "court_hearing_rate": 2500,
        "bio": "District & Consumer Forum practitioner focused on transparent tenant-landlord and e-commerce dispute resolution.",
    },
    {
        "id": "adv-rajesh-kulkarni",
        "name": "Adv. Rajesh Kulkarni",
        "bar_council_id": "MAH/2914/2014",
        "city": "Pune",
        "experience_years": 11,
        "languages": ["Marathi", "Hindi", "English"],
        "specialties": ["Property & Rent", "Affidavits", "Civil Notices"],
        "verified": True,
        "rating": 4.8,
        "reviews_count": 98,
        "services": {
            "legal_notice": 1400,
            "rent_agreement": 900,
            "affidavit": 500,
            "rti_application": 700,
        },
        "court_hearing_rate": 2200,
        "bio": "Civil and property advocate helping citizens with clear leave-and-license agreements, notices, and affidavits.",
    },
    {
        "id": "adv-priya-nair",
        "name": "Adv. Priya Nair",
        "bar_council_id": "KAR/1803/2018",
        "city": "Bengaluru",
        "experience_years": 7,
        "languages": ["English", "Malayalam", "Kannada", "Hindi"],
        "specialties": ["Consumer Complaints", "Employment & Contracts", "RTI"],
        "verified": True,
        "rating": 4.9,
        "reviews_count": 116,
        "services": {
            "legal_notice": 1600,
            "consumer_complaint": 3200,
            "rti_application": 600,
            "rent_agreement": 1100,
        },
        "court_hearing_rate": 2800,
        "bio": "Focuses on consumer protection, SaaS/service refund disputes, and plain-language contract reviews.",
    },
    {
        "id": "adv-arjun-chatterjee",
        "name": "Adv. Arjun Chatterjee",
        "bar_council_id": "WB/3310/2015",
        "city": "Kolkata",
        "experience_years": 10,
        "languages": ["Bengali", "Hindi", "English"],
        "specialties": ["RTI Applications", "Public Grievance", "Legal Notices"],
        "verified": True,
        "rating": 4.7,
        "reviews_count": 84,
        "services": {
            "rti_application": 500,
            "legal_notice": 1300,
            "affidavit": 450,
            "consumer_complaint": 2600,
        },
        "court_hearing_rate": 2000,
        "bio": "Specialist in RTI filings, municipal & government service delays, and statutory legal notices.",
    },
    {
        "id": "adv-kavitha-subramanian",
        "name": "Adv. Kavitha Subramanian",
        "bar_council_id": "TN/5102/2016",
        "city": "Chennai",
        "experience_years": 9,
        "languages": ["Tamil", "English"],
        "specialties": ["Rent & Tenancy", "Family Affidavits", "Consumer Forum"],
        "verified": True,
        "rating": 4.8,
        "reviews_count": 109,
        "services": {
            "rent_agreement": 950,
            "legal_notice": 1500,
            "affidavit": 550,
            "consumer_complaint": 2900,
        },
        "court_hearing_rate": 2400,
        "bio": "Consumer and civil advocate offering fixed-fee drafting and bilingual Tamil/English consultations.",
    },
]

_BOOKINGS: List[Dict] = []


def list_lawyers(
    service: Optional[str] = None,
    language: Optional[str] = None,
    city: Optional[str] = None,
) -> List[Dict]:
    """Filter verified lawyers by service, spoken language, or city."""
    results = LAWYERS
    if service:
        results = [l for l in results if service in l["services"]]
    if language:
        lang_lower = language.strip().lower()
        results = [
            l for l in results if any(lang_lower == x.lower() for x in l["languages"])
        ]
    if city:
        city_lower = city.strip().lower()
        results = [l for l in results if city_lower in l["city"].lower()]
    return results


def create_booking(
    lawyer_id: str,
    service_id: str,
    client_name: str,
    client_phone: str,
    notes: str = "",
) -> Optional[Dict]:
    """Create a fixed-price lawyer booking confirmation."""
    lawyer = next((l for l in LAWYERS if l["id"] == lawyer_id), None)
    if not lawyer:
        return None
    price = lawyer["services"].get(service_id)
    if price is None:
        return None

    booking = {
        "booking_id": f"NS-{uuid.uuid4().hex[:8].upper()}",
        "lawyer_id": lawyer["id"],
        "lawyer_name": lawyer["name"],
        "bar_council_id": lawyer["bar_council_id"],
        "service_id": service_id,
        "fixed_price_inr": price,
        "court_hearing_rate_inr": lawyer["court_hearing_rate"],
        "client_name": client_name.strip(),
        "client_phone": client_phone.strip(),
        "notes": notes.strip(),
        "status": "Confirmed (Fixed-Price Quote Locked)",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _BOOKINGS.append(booking)
    return booking
