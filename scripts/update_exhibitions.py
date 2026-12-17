"""Track major tech and healthcare exhibitions into data/exhibitions.json."""

from __future__ import annotations

import json
import os
import re
import urllib.error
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
        "start": "2027-01-25",
        "end": "2027-01-28",
        "date_text": "2027-01-25 ~ 2027-01-28",
        "location": "Dubai, UAE",
        "link": "https://www.worldhealthexpo.com/",
    },
    {
        "id": "vive27",
        "title": "ViVE",
        "year": 2027,
        "full_name": "ViVE Digital Health Event",
        "category": "Exhibition",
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
        "start": "2027-04-13",
        "end": "2027-04-15",
        "date_text": "2027-04-13 ~ 2027-04-15",
        "location": "Munich, Germany",
        "link": "https://www.dmea.de/en/",
    },
    {
        "id": "hlthusa27",
        "title": "HLTH USA",
        "year": 2027,
        "full_name": "HLTH USA Health Innovation Event",
        "category": "Exhibition",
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
        "start": "2027-11-15",
        "end": "2027-11-18",
        "date_text": "2027-11-15 ~ 2027-11-18",
        "location": "D\u00fcsseldorf, Germany",
        "link": "https://www.medica-tradefair.com/",
    },
]


def fetch_html(url: str, timeout: int = 15) -> str:
    """Fetch HTML text from an official exhibition webpage."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; WondooSeoExhibitionBot/1.0)",
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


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
    """Extract upcoming Event startDate, endDate, and location from JSON-LD."""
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
                    "start": start,
                    "end": end,
                    "location": normalize_location(ev.get("location")),
                }
    return None


def extract_with_gemini_api(
    item: dict[str, Any], api_key: str, today_str: str
) -> dict[str, str] | None:
    """Verify next official exhibition dates via Gemini Interactions REST API."""
    prompt = (
        f"Verify the next upcoming official dates (>= {today_str}) and location "
        f"for the exhibition '{item['title']}' ({item['full_name']}) from its "
        f"official site {item['link']}. Only return confirmed official dates; if "
        "not yet officially announced, return empty strings for start and end."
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
                        "start": {"type": "string"},
                        "end": {"type": "string"},
                        "location": {"type": "string"},
                    },
                    "required": ["start", "end", "location"],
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

    start = str(result.get("start", ""))[:10]
    end = str(result.get("end", start))[:10] or start
    location = str(result.get("location", "")).strip()
    if (
        ISO_DATE_RE.match(start)
        and ISO_DATE_RE.match(end)
        and start <= end
        and end >= today_str
    ):
        return {"start": start, "end": end, "location": location}
    return None


def track_exhibitions(today_str: str) -> list[dict[str, Any]]:
    """Build updated exhibition schedule list from official portals and baselines."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    tracked: list[dict[str, Any]] = []

    for base in EXHIBITION_BASELINES:
        item = dict(base)
        extracted: dict[str, str] | None = None

        try:
            html_text = fetch_html(item["link"])
            extracted = extract_from_json_ld(html_text, today_str)
        except (urllib.error.URLError, TimeoutError):
            extracted = None

        if extracted is None and api_key:
            extracted = extract_with_gemini_api(item, api_key, today_str)

        if extracted is not None:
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
    return tracked


def main() -> None:
    """Refresh data/exhibitions.json from official portals with safe fallback."""
    EXHIBITIONS_PATH.parent.mkdir(parents=True, exist_ok=True)
    now_utc = datetime.now(timezone.utc)
    today_str = now_utc.strftime("%Y-%m-%d")

    exhibitions = track_exhibitions(today_str=today_str)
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


if __name__ == "__main__":
    main()
