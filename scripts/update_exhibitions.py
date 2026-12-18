"""Track major tech and healthcare exhibitions into data/exhibitions.json."""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
EXHIBITIONS_PATH = ROOT_DIR / "data" / "exhibitions.json"
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
LD_JSON_RE = re.compile(
    r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
    re.DOTALL | re.IGNORECASE,
)

EXHIBITION_BASELINES: list[dict[str, Any]] = [
    {
        "id": "ces27",
        "title": "CES",
        "year": 2027,
        "full_name": "Consumer Electronics Show",
        "category": "Exhibition",
        "organizer": "Consumer Technology Association (CTA)",
        "aliases": ["CES", "Consumer Electronics Show"],
        "start": "2027-01-06",
        "end": "2027-01-09",
        "date_text": "2027-01-06 ~ 2027-01-09",
        "location": "Las Vegas, USA",
        "link": "https://www.ces.tech/",
    },
    {
        "id": "whxdubai27",
        "title": "WHX Dubai",
        "year": 2027,
        "full_name": "World Health Expo Dubai (formerly Arab Health)",
        "category": "Exhibition",
        "organizer": "Informa Markets",
        "aliases": ["WHX Dubai", "World Health Expo Dubai", "Arab Health"],
        "start": "2027-01-25",
        "end": "2027-01-28",
        "date_text": "2027-01-25 ~ 2027-01-28",
        "location": "Dubai, UAE",
        "link": "https://www.worldhealthexpo.com/",
    },
    {
        "id": "kimes27",
        "title": "KIMES",
        "year": 2027,
        "full_name": "Korea International Medical & Hospital Equipment Show",
        "category": "Exhibition",
        "organizer": "Korea E&EX, KMDICA & KMDIA",
        "aliases": [
            "KIMES",
            "Korea International Medical & Hospital Equipment Show",
            "국제의료기기 병원설비전시회",
            "국제의료기기·병원설비전시회",
        ],
        "start": "2027-03-18",
        "end": "2027-03-21",
        "date_text": "2027-03-18 ~ 2027-03-21",
        "location": "Seoul, South Korea",
        "link": "https://kimes.kr/",
    },
    {
        "id": "vive27",
        "title": "ViVE",
        "year": 2027,
        "full_name": "ViVE Digital Health Event",
        "category": "Exhibition",
        "organizer": "HLTH & CHIME",
        "aliases": ["ViVE", "ViVE Digital Health Event"],
        "start": "2027-03-14",
        "end": "2027-03-17",
        "date_text": "2027-03-14 ~ 2027-03-17",
        "location": "Nashville, USA",
        "link": "https://www.viveevent.com/",
    },
    {
        "id": "himss27",
        "title": "HIMSS",
        "year": 2027,
        "full_name": "HIMSS Global Health Conference & Exhibition",
        "category": "Exhibition",
        "organizer": "HIMSS",
        "aliases": ["HIMSS", "HIMSS Global Health Conference & Exhibition"],
        "start": "2027-04-05",
        "end": "2027-04-08",
        "date_text": "2027-04-05 ~ 2027-04-08",
        "location": "Chicago, USA",
        "link": "https://www.himssconference.com/",
    },
    {
        "id": "dmea27",
        "title": "DMEA",
        "year": 2027,
        "full_name": "DMEA - Connecting Digital Health",
        "category": "Exhibition",
        "organizer": "bvitg & Messe Berlin",
        "aliases": ["DMEA", "DMEA - Connecting Digital Health", "conhIT"],
        "start": "2027-04-13",
        "end": "2027-04-15",
        "date_text": "2027-04-13 ~ 2027-04-15",
        "location": "Munich, Germany",
        "link": "https://www.dmea.de/en/",
    },
    {
        "id": "khf27",
        "title": "KHF",
        "year": 2027,
        "full_name": "K-Hospital + Health Tech Fair",
        "category": "Exhibition",
        "organizer": "Korean Hospital Association (KHA)",
        "aliases": [
            "KHF",
            "K-Hospital + Health Tech Fair",
            "K-HOSPITAL+HEALTH TECH FAIR",
            "K-Hospital Fair",
            "국제 병원의료산업 박람회",
            "국제병원의료산업박람회",
        ],
        "start": "2027-08-24",
        "end": "2027-08-26",
        "date_text": "2027-08-24 ~ 2027-08-26",
        "location": "Seoul, South Korea",
        "link": "https://khospital.org/",
    },
    {
        "id": "hlthusa27",
        "title": "HLTH USA",
        "year": 2027,
        "full_name": "HLTH USA Health Innovation Event",
        "category": "Exhibition",
        "organizer": "HLTH",
        "aliases": ["HLTH USA", "HLTH", "HLTH USA Health Innovation Event"],
        "start": "2027-10-17",
        "end": "2027-10-20",
        "date_text": "2027-10-17 ~ 2027-10-20",
        "location": "Las Vegas, USA",
        "link": "https://hlth.com/",
    },
    {
        "id": "medica27",
        "title": "MEDICA",
        "year": 2027,
        "full_name": "MEDICA World Forum for Medicine",
        "category": "Exhibition",
        "organizer": "Messe D\u00fcsseldorf",
        "aliases": ["MEDICA", "MEDICA World Forum for Medicine"],
        "start": "2027-11-15",
        "end": "2027-11-18",
        "date_text": "2027-11-15 ~ 2027-11-18",
        "location": "D\u00fcsseldorf, Germany",
        "link": "https://www.medica-tradefair.com/",
    },
    {
        "id": "dhp27",
        "title": "DHP",
        "year": 2027,
        "full_name": "Digital Healthcare Partners Annual Conference",
        "category": "Exhibition",
        "organizer": "Digital Healthcare Partners (DHP)",
        "aliases": [
            "DHP",
            "DHP Annual Conference",
            "Digital Healthcare Partners",
            "Digital Healthcare Partners Annual Conference",
            "DHP Demo Day",
            "DHP 데모데이",
            "디지털 헬스케어 파트너스",
        ],
        "start": "",
        "end": "",
        "date_text": "TBA (Typically Nov)",
        "location": "Seoul, South Korea",
        "link": "https://dhpartners.io/",
    },
]


def fetch_html(url: str, timeout: int = 15) -> tuple[str, str]:
    """Fetch HTML text and the final resolved URL after HTTP redirects."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; WondooSeoExhibitionBot/1.0)",
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace"), resp.geturl()


def normalize_name(value: str) -> str:
    """Normalize an event name for alias matching without year tokens."""
    stripped = re.sub(r"\b20\d{2}\b", " ", value.lower())
    cleaned = re.sub(r"[^a-z0-9\uac00-\ud7a3]+", " ", stripped)
    return " ".join(cleaned.split())


def registrable_domain(url: str) -> str:
    """Return lowercase host without leading www. for domain-move comparisons."""
    host = urllib.parse.urlparse(url).netloc.lower().split(":")[0]
    return host[4:] if host.startswith("www.") else host


def normalize_location(loc: Any) -> str:
    """Convert a JSON-LD location value into a compact City, Country string."""
    if isinstance(loc, dict):
        addr = loc.get("address")
        if isinstance(addr, dict):
            city = str(addr.get("addressLocality", "")).strip()
            country = str(addr.get("addressCountry", "")).strip()
            joined = ", ".join(p for p in (city, country) if p)
            if joined:
                return joined
        name = str(loc.get("name", "")).strip()
        if name:
            return name
    elif isinstance(loc, str) and loc.strip():
        return loc.strip()
    return ""


def iter_event_nodes(node: Any) -> list[dict[str, Any]]:
    """Collect Schema.org Event objects from nested JSON-LD graphs."""
    found: list[dict[str, Any]] = []
    if isinstance(node, list):
        for item in node:
            found.extend(iter_event_nodes(item))
    elif isinstance(node, dict):
        node_type = node.get("@type")
        is_event = (
            node_type == "Event"
            or (isinstance(node_type, list) and "Event" in node_type)
        )
        if is_event:
            found.append(node)
        if "@graph" in node:
            found.extend(iter_event_nodes(node["@graph"]))
    return found


def extract_from_json_ld(
    html_text: str, today_str: str
) -> dict[str, str] | None:
    """Extract upcoming Event dates, name, and location from JSON-LD."""
    for raw_block in LD_JSON_RE.findall(html_text):
        try:
            parsed = json.loads(raw_block.strip())
        except json.JSONDecodeError:
            continue
        for ev in iter_event_nodes(parsed):
            start = str(ev.get("startDate", ""))[:10]
            end = str(ev.get("endDate", start))[:10] or start
            if (
                ISO_DATE_RE.match(start)
                and ISO_DATE_RE.match(end)
                and start <= end
                and end >= today_str
            ):
                return {
                    "official_name": str(ev.get("name", "")).strip(),
                    "start": start,
                    "end": end,
                    "location": normalize_location(ev.get("location")),
                    "official_url": str(ev.get("url", "")).strip(),
                    "status": "active",
                    "status_note": "",
                }
    return None


def extract_with_gemini_api(
    item: dict[str, Any], api_key: str, today_str: str
) -> dict[str, str] | None:
    """Verify official exhibition name, dates, and URL via Gemini Interactions API."""
    aliases_text = ", ".join(item.get("aliases", []))
    organizer = item.get("organizer", "")
    prompt = (
        f"Verify the next upcoming official dates (>= {today_str}), official brand name, "
        f"official URL, location, and event status for the exhibition currently listed as "
        f"'{item['title']}' ({item['full_name']}). Organizer: {organizer}. "
        f"Known aliases: {aliases_text}. Current URL: {item['link']}. "
        "Classify status as: "
        "'active' if confirmed upcoming dates (>= today) are published; "
        "'unannounced' if this is an ongoing annual event whose next dates are not yet published; "
        "'discontinued' ONLY if there is explicit official evidence that the event is permanently "
        "cancelled, discontinued, or shut down, or has not been held for 2+ consecutive years with no successor. "
        "If the organizer rebranded the event name, return the new name in official_name and briefly explain in status_note. "
        "Only return confirmed official dates; if unannounced or discontinued, return empty strings for start and end."
    )
    payload = json.dumps(
        {
            "model": "gemini-3.8-flash",
            "input": prompt,
            "tools": [{"type": "google_search"}, {"type": "url_context"}],
            "response_format": {
                "type": "text",
                "mime_type": "application/json",
                "schema": {
                    "type": "object",
                    "properties": {
                        "official_name": {"type": "string"},
                        "start": {"type": "string"},
                        "end": {"type": "string"},
                        "location": {"type": "string"},
                        "official_url": {"type": "string"},
                        "status": {
                            "type": "string",
                            "enum": ["active", "unannounced", "discontinued"],
                        },
                        "status_note": {"type": "string"},
                    },
                    "required": [
                        "official_name",
                        "start",
                        "end",
                        "location",
                        "official_url",
                        "status",
                        "status_note",
                    ],
                },
            },
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=payload,
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
            "Api-Revision": "2026-05-20",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return None

    outputs = body.get("outputs") or []
    raw_text = ""
    for out in reversed(outputs):
        if isinstance(out, dict):
            if isinstance(out.get("text"), str) and out["text"].strip():
                raw_text = out["text"].strip()
                break
            for chunk in out.get("content", []):
                if isinstance(chunk, dict) and isinstance(chunk.get("text"), str):
                    raw_text = chunk["text"].strip()
                    break
            if raw_text:
                break

    if not raw_text:
        return None

    try:
        result = json.loads(raw_text)
    except json.JSONDecodeError:
        return None

    official_name = str(result.get("official_name", "")).strip()
    start = str(result.get("start", ""))[:10]
    end = str(result.get("end", start))[:10] or start
    has_valid_dates = bool(
        ISO_DATE_RE.match(start)
        and ISO_DATE_RE.match(end)
        and start <= end
        and end >= today_str
    )
    if not has_valid_dates:
        start = ""
        end = ""

    status = str(result.get("status", "")).strip().lower()
    if status not in {"active", "unannounced", "discontinued"}:
        status = "active" if has_valid_dates else "unannounced"
    status_note = str(result.get("status_note", "")).strip()

    if has_valid_dates or status == "discontinued" or official_name:
        return {
            "official_name": official_name,
            "start": start,
            "end": end,
            "location": str(result.get("location", "")).strip(),
            "official_url": str(result.get("official_url", "")).strip(),
            "status": status,
            "status_note": status_note,
        }
    return None


def detect_review_alert(
    item: dict[str, Any],
    extracted: dict[str, str] | None,
) -> dict[str, str] | None:
    """Flag only event discontinuation or unlisted official brand name changes."""
    if not extracted:
        return None

    reasons: list[str] = []
    alert_types: list[str] = []
    known_norms = [
        normalize_name(name)
        for name in [item["title"], item["full_name"], *item.get("aliases", [])]
        if normalize_name(name)
    ]

    detected_name = extracted.get("official_name", "").strip()
    if detected_name:
        norm_detected = normalize_name(detected_name)
        if norm_detected and not any(
            alias in norm_detected or norm_detected in alias for alias in known_norms
        ):
            alert_types.append("rebrand")
            reasons.append(f"name changed to '{detected_name}'")

    if extracted.get("status") == "discontinued":
        alert_types.append("discontinued")
        note = extracted.get("status_note", "").strip()
        reasons.append(note or "event appears discontinued or no longer held")

    if not reasons:
        return None

    return {
        "id": item["id"],
        "alert_type": "+".join(alert_types),
        "current_title": item["title"],
        "organizer": str(item.get("organizer", "")),
        "detected_name": detected_name,
        "detected_url": extracted.get("official_url", "").strip() or item["link"],
        "reason": "; ".join(reasons),
    }


def track_exhibitions(today_str: str) -> tuple[list[dict[str, Any]], list[dict[str, str]]]:
    """Track official exhibition schedules and flag rebrands or discontinuations."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    tracked: list[dict[str, Any]] = []
    review_alerts: list[dict[str, str]] = []

    for base in EXHIBITION_BASELINES:
        item = dict(base)
        extracted: dict[str, str] | None = None

        try:
            html_text, _ = fetch_html(item["link"])
            extracted = extract_from_json_ld(html_text, today_str)
        except (urllib.error.URLError, TimeoutError):
            extracted = None

        if extracted is None and api_key:
            extracted = extract_with_gemini_api(item, api_key, today_str)

        alert = detect_review_alert(item, extracted)
        if alert is not None:
            review_alerts.append(alert)
        elif extracted is not None and extracted.get("start") and extracted.get("end"):
            item["start"] = extracted["start"]
            item["end"] = extracted["end"]
            item["date_text"] = f"{extracted['start']} ~ {extracted['end']}"
            item["year"] = int(extracted["start"][:4])
            if extracted["location"]:
                item["location"] = extracted["location"]

        if not item["end"] or item["end"] >= today_str:
            tracked.append(item)

    tracked.sort(
        key=lambda entry: (
            entry["start"] or "9999-12-31",
            entry["year"],
            entry["title"],
        )
    )
    return tracked, review_alerts


def main() -> None:
    """Refresh data/exhibitions.json and optionally emit review alert JSON."""
    EXHIBITIONS_PATH.parent.mkdir(parents=True, exist_ok=True)
    now_utc = datetime.now(timezone.utc)
    today_str = now_utc.strftime("%Y-%m-%d")

    exhibitions, review_alerts = track_exhibitions(today_str=today_str)
    if exhibitions:
        EXHIBITIONS_PATH.write_text(
            json.dumps(
                {
                    "updated_at": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "source": "Official exhibition portals (JSON-LD + Gemini API tracker)",
                    "exhibitions": exhibitions,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    alert_path_raw = (
        os.environ.get("EXHIBITION_ALERT_PATH")
        or os.environ.get("REBRAND_ALERT_PATH", "")
    ).strip()
    if alert_path_raw:
        alert_path = Path(alert_path_raw)
        alert_path.parent.mkdir(parents=True, exist_ok=True)
        alert_path.write_text(
            json.dumps(review_alerts, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )


if __name__ == "__main__":
    main()
