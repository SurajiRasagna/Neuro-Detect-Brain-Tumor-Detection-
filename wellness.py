"""Brain Health & Wellness Flask blueprint, SQLite persistence, and healthcare location lookup."""

from __future__ import annotations

from datetime import date, datetime, timedelta
import math
import os
import re
import threading
import time
from urllib.parse import urlencode

from flask import Blueprint, jsonify, render_template, request, session
import requests

try:
    from urllib3.util import connection as _urllib3_connection

    # Some networks advertise IPv6 routes that silently blackhole traffic, which
    # makes the Overpass API hang until the read timeout is reached. Prefer IPv4
    # for the outbound HTTP calls made by `requests`. Set OSM_FORCE_IPV4=0 to
    # restore the default dual-stack behaviour.
    if os.environ.get("OSM_FORCE_IPV4", "1").strip().lower() not in {"0", "false", "no", "off"}:
        _urllib3_connection.HAS_IPV6 = False
except ImportError:  # pragma: no cover - urllib3 ships with requests
    pass

from wellness_data import (
    EXERCISES,
    FOOD_CATEGORIES,
    FOODS,
    HABITS,
    HYDRATION_GUIDES,
    MEAL_CATEGORIES,
    MEAL_SUGGESTIONS,
    MEDICAL_DISCLAIMERS,
    MYTHS_FACTS,
    SPECIALISTS,
    SYMPTOMS,
    TIPS,
    URGENT_SIGNS,
)

HABIT_KEYS = {h["key"] for h in HABITS}
EXERCISE_MAP = {e["key"]: e for e in EXERCISES}
TIP_IDS = {t["id"] for t in TIPS}

PLACES_API_BASE = "https://places.googleapis.com/v1"
PLACES_SEARCH_FIELD_MASK = (
    "places.id,"
    "places.displayName,"
    "places.formattedAddress,"
    "places.location,"
    "places.types,"
    "places.primaryTypeDisplayName,"
    "places.rating,"
    "places.userRatingCount,"
    "places.currentOpeningHours.openNow,"
    "places.googleMapsUri"
)
PLACES_DETAILS_FIELD_MASK = (
    "id,"
    "displayName,"
    "formattedAddress,"
    "nationalPhoneNumber,"
    "internationalPhoneNumber,"
    "websiteUri,"
    "rating,"
    "userRatingCount,"
    "currentOpeningHours,"
    "regularOpeningHours,"
    "googleMapsUri"
)
PLACE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,160}$")

# Only supported Table A types ("doctor", "hospital", "medical_clinic") are passed
# to Places API (New) type filters; sub-specialties are queried via textQuery.
SEARCH_CATEGORIES = {
    "all": {
        "label": "All Neuro Specialists, Hospitals & Clinics",
        "text_query": "neurologist neurosurgeon hospital medical clinic",
        "nearby_types": ["doctor", "hospital", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["neurolog", "neurosurg", "oncolog", "brain", "neuro", "hospital", "clinic"],
        "is_subspecialty": False,
    },
    "neurologist": {
        "label": "Neurologists",
        "text_query": "neurologist",
        "nearby_types": ["doctor", "hospital", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["neurolog", "neuro", "brain", "nerve"],
        "is_subspecialty": True,
    },
    "neurosurgeon": {
        "label": "Neurosurgeons",
        "text_query": "neurosurgeon",
        "nearby_types": ["doctor", "hospital", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["neurosurg", "neuro", "brain", "spine", "surgery"],
        "is_subspecialty": True,
    },
    "neuro_oncologist": {
        "label": "Neuro-oncologists",
        "text_query": "neuro oncologist brain tumor specialist",
        "nearby_types": ["doctor", "hospital", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["oncolog", "cancer", "tumor", "neuro"],
        "is_subspecialty": True,
    },
    "brain_specialist": {
        "label": "Brain & Nervous System Specialists",
        "text_query": "brain and nervous system specialist neurology",
        "nearby_types": ["doctor", "hospital", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["brain", "nervous", "neurolog", "neurosurg", "neuro"],
        "is_subspecialty": True,
    },
    "hospital": {
        "label": "Hospitals",
        "text_query": "hospital",
        "nearby_types": ["hospital"],
        "text_included_type": "hospital",
        "keywords": ["hospital", "medical center"],
        "is_subspecialty": False,
    },
    "medical_clinic": {
        "label": "Medical Clinics",
        "text_query": "medical clinic",
        "nearby_types": ["medical_clinic"],
        "text_included_type": "medical_clinic",
        "keywords": ["clinic", "medical"],
        "is_subspecialty": False,
    },
    "radiologist": {
        "label": "Radiologists / Imaging",
        "text_query": "radiology MRI brain imaging center",
        "nearby_types": ["doctor", "medical_clinic", "hospital"],
        "text_included_type": None,
        "keywords": ["radiolog", "imaging", "mri", "diagnostic", "scan"],
        "is_subspecialty": True,
    },
    "general_physician": {
        "label": "General Physicians",
        "text_query": "general physician primary care doctor",
        "nearby_types": ["doctor", "medical_clinic"],
        "text_included_type": None,
        "keywords": ["general", "family", "internal", "primary", "physician", "clinic"],
        "is_subspecialty": True,
    },
}


class PlacesApiError(Exception):
    """Structured error raised when Google Places API (New) is unconfigured or fails."""

    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def init_wellness_db(db_fn) -> None:
    """Create wellness tracking tables in the existing SQLite database if absent."""
    con = db_fn()
    con.executescript(
        """
        CREATE TABLE IF NOT EXISTS habit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            habit_key TEXT NOT NULL,
            log_date TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, habit_key, log_date),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS favorite_tips (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            tip_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(user_id, tip_id),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS exercise_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            exercise_key TEXT NOT NULL,
            log_date TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 1,
            duration_minutes INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, exercise_key, log_date),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS wellness_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            log_date TEXT NOT NULL,
            habits_completed INTEGER NOT NULL DEFAULT 0,
            habits_total INTEGER NOT NULL DEFAULT 9,
            habit_pct REAL NOT NULL DEFAULT 0,
            exercises_completed INTEGER NOT NULL DEFAULT 0,
            exercises_total INTEGER NOT NULL DEFAULT 6,
            exercise_minutes INTEGER NOT NULL DEFAULT 0,
            hydration_glasses INTEGER NOT NULL DEFAULT 0,
            wellness_score REAL NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, log_date),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """
    )
    con.commit()
    con.close()


def _safe_date(raw: str | None) -> str:
    """Validate YYYY-MM-DD date string; fallback to today's local date."""
    if raw:
        try:
            return date.fromisoformat(raw.strip()[:10]).isoformat()
        except ValueError:
            pass
    return date.today().isoformat()


def _recompute_daily_progress(con, user_id: int, log_date: str) -> dict:
    """Recompute and persist daily summary row in wellness_progress."""
    habits_completed = con.execute(
        "SELECT COUNT(*) c FROM habit_logs WHERE user_id=? AND log_date=? AND completed=1",
        (user_id, log_date),
    ).fetchone()["c"]
    ex_row = con.execute(
        """
        SELECT COUNT(*) c, COALESCE(SUM(duration_minutes), 0) mins
        FROM exercise_logs
        WHERE user_id=? AND log_date=? AND completed=1
        """,
        (user_id, log_date),
    ).fetchone()
    exercises_completed = ex_row["c"]
    exercise_minutes = ex_row["mins"]

    existing = con.execute(
        "SELECT hydration_glasses FROM wellness_progress WHERE user_id=? AND log_date=?",
        (user_id, log_date),
    ).fetchone()
    hydration_glasses = existing["hydration_glasses"] if existing else 0

    habits_total = len(HABITS)
    exercises_total = len(EXERCISES)
    habit_pct = round((habits_completed / habits_total) * 100, 1) if habits_total else 0.0
    ex_pct = round((exercises_completed / exercises_total) * 100, 1) if exercises_total else 0.0
    # Combined general wellness engagement score (65% habits, 35% movement).
    wellness_score = round(habit_pct * 0.65 + ex_pct * 0.35, 1)
    now = datetime.now().isoformat(timespec="seconds")

    con.execute(
        """
        INSERT INTO wellness_progress(
            user_id, log_date, habits_completed, habits_total, habit_pct,
            exercises_completed, exercises_total, exercise_minutes,
            hydration_glasses, wellness_score, updated_at
        )
        VALUES(?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(user_id, log_date) DO UPDATE SET
            habits_completed=excluded.habits_completed,
            habits_total=excluded.habits_total,
            habit_pct=excluded.habit_pct,
            exercises_completed=excluded.exercises_completed,
            exercises_total=excluded.exercises_total,
            exercise_minutes=excluded.exercise_minutes,
            wellness_score=excluded.wellness_score,
            updated_at=excluded.updated_at
        """,
        (
            user_id,
            log_date,
            habits_completed,
            habits_total,
            habit_pct,
            exercises_completed,
            exercises_total,
            exercise_minutes,
            hydration_glasses,
            wellness_score,
            now,
        ),
    )
    return {
        "log_date": log_date,
        "habits_completed": habits_completed,
        "habits_total": habits_total,
        "habit_pct": habit_pct,
        "exercises_completed": exercises_completed,
        "exercises_total": exercises_total,
        "exercise_minutes": exercise_minutes,
        "hydration_glasses": hydration_glasses,
        "wellness_score": wellness_score,
    }


def _build_user_state(con, user_id: int, target_date: str) -> dict:
    """Gather daily habits, exercises, favorites, and 7-day wellness trend."""
    completed_habits = [
        r["habit_key"]
        for r in con.execute(
            "SELECT habit_key FROM habit_logs WHERE user_id=? AND log_date=? AND completed=1",
            (user_id, target_date),
        ).fetchall()
    ]
    completed_exercises = [
        r["exercise_key"]
        for r in con.execute(
            "SELECT exercise_key FROM exercise_logs WHERE user_id=? AND log_date=? AND completed=1",
            (user_id, target_date),
        ).fetchall()
    ]
    favorite_tips = [
        r["tip_id"]
        for r in con.execute(
            "SELECT tip_id FROM favorite_tips WHERE user_id=? ORDER BY id DESC",
            (user_id,),
        ).fetchall()
    ]

    summary = _recompute_daily_progress(con, user_id, target_date)
    con.commit()

    anchor = date.fromisoformat(target_date)
    days = [(anchor - timedelta(days=offset)).isoformat() for offset in range(6, -1, -1)]
    rows = {
        r["log_date"]: dict(r)
        for r in con.execute(
            """
            SELECT log_date, habits_completed, habit_pct, exercises_completed,
                   exercise_minutes, hydration_glasses, wellness_score
            FROM wellness_progress
            WHERE user_id=? AND log_date BETWEEN ? AND ?
            """,
            (user_id, days[0], days[-1]),
        ).fetchall()
    }

    weekly = []
    for d in days:
        item = rows.get(
            d,
            {
                "log_date": d,
                "habits_completed": 0,
                "habit_pct": 0,
                "exercises_completed": 0,
                "exercise_minutes": 0,
                "hydration_glasses": 0,
                "wellness_score": 0,
            },
        )
        dt = date.fromisoformat(d)
        item["label"] = dt.strftime("%a %d")
        weekly.append(item)

    weekly_avg_habit = round(sum(w["habit_pct"] for w in weekly) / 7, 1)
    weekly_minutes = sum(w["exercise_minutes"] for w in weekly)

    return {
        "date": target_date,
        "completed_habits": completed_habits,
        "completed_exercises": completed_exercises,
        "favorite_tips": favorite_tips,
        "summary": summary,
        "weekly": weekly,
        "weekly_avg_habit_pct": weekly_avg_habit,
        "weekly_exercise_minutes": weekly_minutes,
    }


def _get_places_api_key() -> str:
    """Read the server-side Google Places API (New) key from environment."""
    return (os.environ.get("GOOGLE_PLACES_API_KEY") or "").strip()


def _get_maps_js_api_key() -> str:
    """Read the optional browser-restricted Maps JavaScript API key from environment."""
    return (os.environ.get("GOOGLE_MAPS_JS_API_KEY") or "").strip()


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in kilometers between two WGS84 coordinates."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def _places_request(
    method: str,
    path: str,
    field_mask: str,
    payload: dict | None = None,
    timeout: int = 12,
) -> dict:
    """Execute a server-side Google Places API (New) request without logging credentials."""
    api_key = _get_places_api_key()
    if not api_key:
        raise PlacesApiError(
            503,
            "API_NOT_CONFIGURED",
            "Google Places API (New) is not configured on the server. Add GOOGLE_PLACES_API_KEY to your .env file and restart the app.",
        )

    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
        "X-Goog-FieldMask": field_mask,
    }
    url = f"{PLACES_API_BASE}{path}"

    try:
        resp = requests.request(method, url, headers=headers, json=payload, timeout=timeout)
    except requests.Timeout as exc:
        raise PlacesApiError(
            504,
            "TIMEOUT",
            "Google Places API request timed out. Please try again in a moment.",
        ) from exc
    except requests.RequestException as exc:
        raise PlacesApiError(
            503,
            "NETWORK_ERROR",
            "Unable to reach Google Places API (New) right now. Please check server connectivity.",
        ) from exc

    try:
        body = resp.json() if resp.content else {}
    except ValueError as exc:
        raise PlacesApiError(
            502,
            "INVALID_RESPONSE",
            "Received an unexpected response from Google Places API (New).",
        ) from exc

    if resp.status_code == 429:
        raise PlacesApiError(
            429,
            "RATE_LIMIT",
            "Google Places API rate limit reached. Please wait briefly before searching again.",
        )

    if not resp.ok:
        err = body.get("error") if isinstance(body, dict) else {}
        err_msg = (err.get("message") or "").strip() if isinstance(err, dict) else ""
        # Never echo back any credential if an upstream message were ever to mention headers.
        if api_key in err_msg:
            err_msg = err_msg.replace(api_key, "[REDACTED]")
        if resp.status_code in (401, 403):
            raise PlacesApiError(
                502,
                "API_AUTH_ERROR",
                err_msg or "Google Places API (New) rejected the server credentials or is not enabled for this project.",
            )
        raise PlacesApiError(
            502,
            "UPSTREAM_ERROR",
            err_msg or f"Google Places API (New) returned status {resp.status_code}.",
        )

    return body if isinstance(body, dict) else {}


def _build_directions_url(
    place_id: str | None,
    name: str | None,
    address: str | None,
    lat: float | None,
    lng: float | None,
) -> str:
    """Construct a standard Google Maps Directions URL from returned place fields."""
    params: dict[str, str] = {"api": "1"}
    if lat is not None and lng is not None:
        params["destination"] = f"{lat},{lng}"
    elif name and address:
        params["destination"] = f"{name}, {address}"
    elif address or name:
        params["destination"] = (address or name or "").strip()
    if place_id:
        params["destination_place_id"] = place_id
    return "https://www.google.com/maps/dir/?" + urlencode(params)


def _format_place_result(
    place: dict,
    category_cfg: dict,
    origin_lat: float | None = None,
    origin_lng: float | None = None,
) -> dict:
    """Normalize a Place resource from Places API (New) without inventing missing fields."""
    place_id = (place.get("id") or "").strip() or None
    display_name = place.get("displayName") or {}
    name = (display_name.get("text") or "").strip() or "Unnamed Healthcare Facility"
    address = (place.get("formattedAddress") or "").strip() or None

    loc = place.get("location") or {}
    p_lat = loc.get("latitude")
    p_lng = loc.get("longitude")
    types = place.get("types") or []
    primary_disp = (place.get("primaryTypeDisplayName") or {}).get("text")
    if not primary_disp and types:
        primary_disp = types[0].replace("_", " ").title()

    opening = place.get("currentOpeningHours") or {}
    open_now = opening.get("openNow") if isinstance(opening.get("openNow"), bool) else None

    rating = place.get("rating")
    review_count = place.get("userRatingCount")
    google_maps_uri = (place.get("googleMapsUri") or "").strip() or None

    distance_km = None
    if origin_lat is not None and origin_lng is not None and p_lat is not None and p_lng is not None:
        distance_km = _haversine_km(origin_lat, origin_lng, float(p_lat), float(p_lng))

    searchable = f"{name} {primary_disp or ''} {' '.join(types)}".lower()
    keywords = category_cfg.get("keywords") or []
    specialty_match = bool(keywords and any(kw in searchable for kw in keywords))

    return {
        "place_id": place_id,
        "name": name,
        "primary_type": primary_disp,
        "types": types[:4],
        "address": address,
        "lat": p_lat,
        "lng": p_lng,
        "rating": rating,
        "review_count": review_count,
        "open_now": open_now,
        "distance_km": distance_km,
        "google_maps_uri": google_maps_uri,
        "directions_url": _build_directions_url(place_id, name, address, p_lat, p_lng),
        "specialty_match": specialty_match,
    }


def _search_google_places(
    location: str | None,
    lat: float | None,
    lng: float | None,
    category: str,
    radius_m: int,
) -> dict:
    """Query Google Places API (New) using Nearby Search (lat/lng) or Text Search (text)."""
    category_cfg = SEARCH_CATEGORIES.get(category, SEARCH_CATEGORIES["all"])

    if lat is not None and lng is not None:
        payload = {
            "includedTypes": category_cfg["nearby_types"],
            "maxResultCount": 20,
            "rankPreference": "DISTANCE",
            "locationRestriction": {
                "circle": {
                    "center": {"latitude": lat, "longitude": lng},
                    "radius": float(radius_m),
                }
            },
        }
        data = _places_request("POST", "/places:searchNearby", PLACES_SEARCH_FIELD_MASK, payload=payload)
        search_mode = "nearby_search"
        type_note = (
            "Nearby Search (New) queries Google's supported medical place types (Doctor, Hospital, Medical Clinic) "
            "around your coordinates because sub-specialties do not have dedicated Places types. "
            "For strict specialty keyword search, enter a city or area manually."
            if category_cfg.get("is_subspecialty")
            else None
        )
    else:
        query_text = f"{category_cfg['text_query']} in {location}".strip()
        payload = {
            "textQuery": query_text,
            "maxResultCount": 15,
        }
        if category_cfg.get("text_included_type"):
            payload["includedType"] = category_cfg["text_included_type"]
        data = _places_request("POST", "/places:searchText", PLACES_SEARCH_FIELD_MASK, payload=payload)
        search_mode = "text_search"
        type_note = None

    raw_places = data.get("places") or []
    results = [
        _format_place_result(p, category_cfg, origin_lat=lat, origin_lng=lng)
        for p in raw_places
    ]

    if search_mode == "nearby_search" and category_cfg.get("is_subspecialty"):
        # Prioritize matching specialty keywords while preserving distance ordering within each group.
        results.sort(key=lambda item: (0 if item["specialty_match"] else 1, item["distance_km"] or 9999.0))

    return {
        "ok": True,
        "search_mode": search_mode,
        "category": category,
        "category_label": category_cfg["label"],
        "radius_m": radius_m if search_mode == "nearby_search" else None,
        "origin": {"lat": lat, "lng": lng} if lat is not None and lng is not None else None,
        "resolved_location": location if search_mode == "text_search" else "Current device coordinates",
        "type_note": type_note,
        "results": results,
        "source": "Google Maps Platform Places API (New)",
        "message": (
            None
            if results
            else "No matching doctors, hospitals, or clinics were returned by Google Places for this query."
        ),
    }


def _fetch_place_details(place_id: str) -> dict:
    """Retrieve phone number, website, and opening hours from Place Details (New)."""
    if not PLACE_ID_RE.fullmatch(place_id or ""):
        raise PlacesApiError(400, "INVALID_PLACE_ID", "Invalid Google Place ID.")

    data = _places_request("GET", f"/places/{place_id}", PLACES_DETAILS_FIELD_MASK)
    hours_obj = data.get("currentOpeningHours") or data.get("regularOpeningHours") or {}
    open_now = hours_obj.get("openNow") if isinstance(hours_obj.get("openNow"), bool) else None
    weekday_hours = hours_obj.get("weekdayDescriptions")
    if not isinstance(weekday_hours, list):
        weekday_hours = []

    return {
        "ok": True,
        "place_id": data.get("id") or place_id,
        "name": ((data.get("displayName") or {}).get("text") or "").strip() or None,
        "address": (data.get("formattedAddress") or "").strip() or None,
        "phone": (data.get("nationalPhoneNumber") or data.get("internationalPhoneNumber") or "").strip() or None,
        "international_phone": (data.get("internationalPhoneNumber") or "").strip() or None,
        "website": (data.get("websiteUri") or "").strip() or None,
        "rating": data.get("rating"),
        "review_count": data.get("userRatingCount"),
        "open_now": open_now,
        "weekday_hours": weekday_hours,
        "google_maps_uri": (data.get("googleMapsUri") or "").strip() or None,
    }


def create_wellness_blueprint(db_fn, login_required) -> Blueprint:
    """Create the Brain Health & Wellness Flask blueprint."""
    bp = Blueprint("wellness", __name__)

    @bp.route("/wellness")
    @login_required
    def wellness_dashboard():
        con = db_fn()
        today = date.today().isoformat()
        state = _build_user_state(con, session["user_id"], today)
        con.close()

        day_index = date.today().timetuple().tm_yday
        daily_tip = TIPS[day_index % len(TIPS)]
        tip_categories = ["All"] + sorted({t["category"] for t in TIPS})
        exercise_categories = ["All"] + [e["category"] for e in EXERCISES]

        return render_template(
            "wellness.html",
            disclaimers=MEDICAL_DISCLAIMERS,
            food_categories=FOOD_CATEGORIES,
            meal_categories=MEAL_CATEGORIES,
            foods=FOODS,
            meal_suggestions=MEAL_SUGGESTIONS,
            hydration_guides=HYDRATION_GUIDES,
            specialists=SPECIALISTS,
            exercises=EXERCISES,
            exercise_categories=exercise_categories,
            habits=HABITS,
            tips=TIPS,
            daily_tip=daily_tip,
            tip_categories=tip_categories,
            symptoms=SYMPTOMS,
            urgent_signs=URGENT_SIGNS,
            myths_facts=MYTHS_FACTS,
            wellness_state=state,
            places_configured=bool(_get_places_api_key()),
            maps_js_api_key=_get_maps_js_api_key(),
            search_categories=[
                {"id": key, "label": cfg["label"]}
                for key, cfg in SEARCH_CATEGORIES.items()
            ],
        )

    @bp.route("/api/wellness/state")
    @login_required
    def api_state():
        target_date = _safe_date(request.args.get("date"))
        con = db_fn()
        state = _build_user_state(con, session["user_id"], target_date)
        con.close()
        return jsonify(state)

    @bp.route("/api/wellness/habits/toggle", methods=["POST"])
    @login_required
    def api_toggle_habit():
        data = request.get_json(silent=True) or {}
        habit_key = str(data.get("habit_key", "")).strip()
        if habit_key not in HABIT_KEYS:
            return jsonify({"ok": False, "error": "Invalid habit key."}), 400

        target_date = _safe_date(data.get("date"))
        completed = 1 if bool(data.get("completed", True)) else 0
        now = datetime.now().isoformat(timespec="seconds")

        con = db_fn()
        con.execute(
            """
            INSERT INTO habit_logs(user_id, habit_key, log_date, completed, updated_at)
            VALUES(?,?,?,?,?)
            ON CONFLICT(user_id, habit_key, log_date) DO UPDATE SET
                completed=excluded.completed,
                updated_at=excluded.updated_at
            """,
            (session["user_id"], habit_key, target_date, completed, now),
        )
        state = _build_user_state(con, session["user_id"], target_date)
        con.close()
        return jsonify({"ok": True, "state": state})

    @bp.route("/api/wellness/habits/reset", methods=["POST"])
    @login_required
    def api_reset_habits():
        data = request.get_json(silent=True) or {}
        target_date = _safe_date(data.get("date"))
        con = db_fn()
        con.execute(
            "DELETE FROM habit_logs WHERE user_id=? AND log_date=?",
            (session["user_id"], target_date),
        )
        state = _build_user_state(con, session["user_id"], target_date)
        con.close()
        return jsonify({"ok": True, "state": state})

    @bp.route("/api/wellness/exercises/toggle", methods=["POST"])
    @login_required
    def api_toggle_exercise():
        data = request.get_json(silent=True) or {}
        exercise_key = str(data.get("exercise_key", "")).strip()
        if exercise_key not in EXERCISE_MAP:
            return jsonify({"ok": False, "error": "Invalid exercise key."}), 400

        target_date = _safe_date(data.get("date"))
        completed = 1 if bool(data.get("completed", True)) else 0
        mins = EXERCISE_MAP[exercise_key]["duration_minutes"] if completed else 0
        now = datetime.now().isoformat(timespec="seconds")

        con = db_fn()
        con.execute(
            """
            INSERT INTO exercise_logs(user_id, exercise_key, log_date, completed, duration_minutes, updated_at)
            VALUES(?,?,?,?,?,?)
            ON CONFLICT(user_id, exercise_key, log_date) DO UPDATE SET
                completed=excluded.completed,
                duration_minutes=excluded.duration_minutes,
                updated_at=excluded.updated_at
            """,
            (session["user_id"], exercise_key, target_date, completed, mins, now),
        )
        state = _build_user_state(con, session["user_id"], target_date)
        con.close()
        return jsonify({"ok": True, "state": state})

    @bp.route("/api/wellness/hydration", methods=["POST"])
    @login_required
    def api_hydration():
        data = request.get_json(silent=True) or {}
        target_date = _safe_date(data.get("date"))
        try:
            glasses = max(0, min(int(data.get("glasses", 0)), 20))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid hydration count."}), 400

        con = db_fn()
        _recompute_daily_progress(con, session["user_id"], target_date)
        con.execute(
            "UPDATE wellness_progress SET hydration_glasses=?, updated_at=? WHERE user_id=? AND log_date=?",
            (glasses, datetime.now().isoformat(timespec="seconds"), session["user_id"], target_date),
        )
        state = _build_user_state(con, session["user_id"], target_date)
        con.close()
        return jsonify({"ok": True, "state": state})

    @bp.route("/api/wellness/tips/favorite", methods=["POST"])
    @login_required
    def api_favorite_tip():
        data = request.get_json(silent=True) or {}
        tip_id = str(data.get("tip_id", "")).strip()
        if tip_id not in TIP_IDS:
            return jsonify({"ok": False, "error": "Invalid tip ID."}), 400

        con = db_fn()
        exists = con.execute(
            "SELECT id FROM favorite_tips WHERE user_id=? AND tip_id=?",
            (session["user_id"], tip_id),
        ).fetchone()
        if exists:
            con.execute(
                "DELETE FROM favorite_tips WHERE user_id=? AND tip_id=?",
                (session["user_id"], tip_id),
            )
            saved = False
        else:
            con.execute(
                "INSERT INTO favorite_tips(user_id, tip_id, created_at) VALUES(?,?,?)",
                (session["user_id"], tip_id, datetime.now().isoformat(timespec="seconds")),
            )
            saved = True
        favorites = [
            r["tip_id"]
            for r in con.execute(
                "SELECT tip_id FROM favorite_tips WHERE user_id=? ORDER BY id DESC",
                (session["user_id"],),
            ).fetchall()
        ]
        con.commit()
        con.close()
        return jsonify({"ok": True, "saved": saved, "favorite_tips": favorites})

    @bp.route("/api/wellness/doctors/search")
    @login_required
    def api_doctors_search():
        location = (request.args.get("location") or "").strip()
        category = (request.args.get("category") or request.args.get("specialty") or "all").strip().lower()
        if category not in SEARCH_CATEGORIES:
            category = "all"

        raw_lat = request.args.get("lat")
        raw_lng = request.args.get("lng")
        lat: float | None = None
        lng: float | None = None

        if raw_lat is not None and raw_lng is not None and raw_lat != "" and raw_lng != "":
            try:
                lat = float(raw_lat)
                lng = float(raw_lng)
            except (TypeError, ValueError):
                return jsonify({"ok": False, "error": "Invalid location coordinates provided."}), 400
            if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
                return jsonify({"ok": False, "error": "Coordinates out of valid geographic range."}), 400
        elif len(location) < 2 or len(location) > 160:
            return jsonify(
                {"ok": False, "error": "Please enter a city, area, or postal code (2–160 characters), or use your current location."}
            ), 400

        try:
            radius_m = int(request.args.get("radius", 10000))
        except (TypeError, ValueError):
            radius_m = 10000
        radius_m = max(1000, min(radius_m, 50000))

        try:
            payload = _search_google_places(location or None, lat, lng, category, radius_m)
            return jsonify(payload)
        except PlacesApiError as exc:
            return jsonify(
                {
                    "ok": False,
                    "code": exc.code,
                    "source_status": "unavailable",
                    "results": [],
                    "error": exc.message,
                }
            ), exc.status_code

    @bp.route("/api/wellness/doctors/details/<place_id>")
    @login_required
    def api_doctor_details(place_id: str):
        try:
            payload = _fetch_place_details(place_id)
            return jsonify(payload)
        except PlacesApiError as exc:
            return jsonify({"ok": False, "code": exc.code, "error": exc.message}), exc.status_code

    # ------------------------------------------------------------------ #
    #  OSM / Overpass doctor & hospital finder (no API key required)      #
    # ------------------------------------------------------------------ #

    OSM_NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
    # Overpass API mirrors are tried in order. OSM_OVERPASS_URL can pin a
    # preferred mirror without code changes.
    _overpass_urls: list[str] = []
    for _candidate in (
        os.environ.get("OSM_OVERPASS_URL"),
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
    ):
        _candidate = (_candidate or "").strip()
        if _candidate and _candidate not in _overpass_urls:
            _overpass_urls.append(_candidate)
    # Identify this app to public OSM servers as required by their usage policies.
    OSM_USER_AGENT = "NeuroDetect-WellnessFinder/1.0 (educational brain-tumour detection app; contact via project GitHub)"

    # Public Nominatim asks clients to cache results and send at most one request
    # per second. Both rules are enforced here, server-side.
    _nominatim_cache: dict = {}
    _nominatim_last_request = [0.0]
    _nominatim_lock = threading.Lock()
    _NOMINATIM_CACHE_TTL = 24 * 60 * 60  # 24 hours

    # Overpass queries are relatively expensive; reuse a completed search briefly.
    _overpass_cache: dict = {}
    _OVERPASS_CACHE_TTL = 10 * 60  # 10 minutes
    _OVERPASS_CACHE_MAX = 96

    def _cached_nominatim(cache_key: str):
        item = _nominatim_cache.get(cache_key)
        if not item:
            return None
        if time.time() - item["ts"] > _NOMINATIM_CACHE_TTL:
            _nominatim_cache.pop(cache_key, None)
            return None
        return item["payload"]

    def _store_nominatim(cache_key: str, payload: dict) -> None:
        if len(_nominatim_cache) >= 256:
            # Drop the oldest half rather than growing without bound.
            oldest = sorted(_nominatim_cache.items(), key=lambda kv: kv[1]["ts"])[:128]
            _nominatim_cache.clear()
            _nominatim_cache.update(dict(oldest))
        _nominatim_cache[cache_key] = {"ts": time.time(), "payload": payload}

    def _cached_overpass(cache_key: str):
        item = _overpass_cache.get(cache_key)
        if not item:
            return None
        if time.time() - item["ts"] > _OVERPASS_CACHE_TTL:
            # Keep the entry so `_stale_overpass` can still serve it during an outage.
            return None
        return item["payload"]

    def _store_overpass(cache_key: str, payload: dict) -> None:
        if len(_overpass_cache) >= _OVERPASS_CACHE_MAX:
            oldest = sorted(_overpass_cache.items(), key=lambda kv: kv[1]["ts"])[: _OVERPASS_CACHE_MAX // 2]
            _overpass_cache.clear()
            _overpass_cache.update(dict(oldest))
        _overpass_cache[cache_key] = {"ts": time.time(), "payload": payload}

    def _stale_overpass(cache_key: str):
        """Return an expired cached payload so a transient outage is not fatal."""
        item = _overpass_cache.get(cache_key)
        return item["payload"] if item else None

    # Nominatim can also return bounded OSM places. When every Overpass mirror
    # is down we use it as a lightweight live fallback so the location search
    # still returns real OpenStreetMap facilities instead of only bundled data.
    _NOMINATIM_FALLBACK_TERMS = {
        "all": ("hospital", "clinic", "doctor"),
        "hospital": ("hospital",),
        "clinic": ("clinic",),
        "doctor": ("doctor",),
        "neurologist": ("neurologist",),
        "neurosurgeon": ("neurosurgeon",),
        "neuro_oncologist": ("neuro oncologist",),
    }

    def _nominatim_healthcare_search(lat: float, lng: float, radius_m: int, category: str):
        """Return normalised healthcare POIs near (lat, lng) via bounded Nominatim search.

        Raises requests.RequestException if Nominatim cannot be reached so the
        caller can distinguish an outage from a genuinely empty result set.
        """
        lat_delta = radius_m / 111_320.0
        lng_delta = radius_m / (111_320.0 * max(0.15, math.cos(math.radians(lat))))
        viewbox = f"{lng - lng_delta},{lat + lat_delta},{lng + lng_delta},{lat - lat_delta}"
        terms = _NOMINATIM_FALLBACK_TERMS.get(category, ("hospital",))

        hits: list[dict] = []
        for term in terms:
            params = {
                "q": term,
                "format": "jsonv2",
                "limit": 50,
                "bounded": 1,
                "viewbox": viewbox,
                "extratags": 1,
                "addressdetails": 1,
            }
            with _nominatim_lock:
                elapsed = time.monotonic() - _nominatim_last_request[0]
                if elapsed < 1.05:
                    time.sleep(1.05 - elapsed)
                _nominatim_last_request[0] = time.monotonic()
                resp = requests.get(
                    OSM_NOMINATIM_URL,
                    params=params,
                    headers={"User-Agent": OSM_USER_AGENT, "Accept-Language": "en"},
                    timeout=15,
                )
            if resp.status_code == 429:
                raise requests.RequestException("Nominatim rate limit")
            if not resp.ok:
                raise requests.RequestException(f"Nominatim status {resp.status_code}")
            try:
                batch = resp.json()
            except ValueError as exc:
                raise requests.RequestException("Nominatim invalid response") from exc
            if isinstance(batch, list):
                hits.extend(batch)

        seen_ids: set = set()
        results = []
        for hit in hits:
            osm_type = (hit.get("osm_type") or "node").lower()
            osm_id = hit.get("osm_id")
            if osm_id is None:
                continue
            osm_key = f"{osm_type}/{osm_id}"
            if osm_key in seen_ids:
                continue
            seen_ids.add(osm_key)

            extratags = hit.get("extratags") or {}
            amenity = (extratags.get("amenity") or hit.get("category") or "").strip().lower()
            healthcare = (extratags.get("healthcare") or "").strip().lower()
            hit_type = (hit.get("type") or "").strip().lower()
            is_healthcare = (
                amenity in {"hospital", "clinic", "doctors", "health_centre"}
                or healthcare in {"hospital", "clinic", "doctor", "centre", "health_centre"}
                or any(word in f"{hit_type} {amenity}" for word in ("hospital", "clinic", "doctor"))
            )
            if not is_healthcare:
                continue

            try:
                el_lat = float(hit["lat"])
                el_lng = float(hit["lon"])
            except (KeyError, TypeError, ValueError):
                continue

            dist_km = _haversine_km(lat, lng, el_lat, el_lng)
            if dist_km * 1000 > radius_m + 50:
                continue

            name = (hit.get("name") or extratags.get("name") or "").strip()
            if not name:
                display_name = (hit.get("display_name") or "").strip()
                name = display_name.split(",")[0].strip() if display_name else ""
            if not name:
                continue

            speciality = (
                extratags.get("healthcare:speciality")
                or extratags.get("speciality")
                or ""
            )
            if speciality:
                type_label = speciality.replace(";", " · ").replace("_", " ").title()
            elif healthcare:
                type_label = {
                    "centre": "Healthcare Centre",
                    "health_centre": "Healthcare Centre",
                    "doctor": "Doctor",
                    "hospital": "Hospital",
                    "clinic": "Clinic",
                }.get(healthcare, healthcare.replace("_", " ").title())
            elif amenity:
                type_label = {
                    "doctors": "Doctor",
                    "hospital": "Hospital",
                    "clinic": "Clinic",
                }.get(amenity, amenity.replace("_", " ").title())
            elif hit_type:
                type_label = hit_type.replace("_", " ").title()
            else:
                type_label = "Healthcare Facility"

            addr = hit.get("address") or {}
            addr_parts = []
            for addr_key in ("house_number", "road", "neighbourhood", "suburb",
                             "city", "town", "village", "state", "postcode"):
                value = addr.get(addr_key)
                if value:
                    addr_parts.append(str(value))
            address = ", ".join(dict.fromkeys(addr_parts)) or (hit.get("display_name") or None)

            phone = (extratags.get("phone") or extratags.get("contact:phone") or "").strip() or None
            website = (extratags.get("website") or extratags.get("contact:website") or "").strip() or None
            if website and not website.startswith(("http://", "https://")):
                website = None

            results.append({
                "osm_id": osm_key,
                "name": name,
                "type_label": type_label,
                "address": address,
                "phone": phone,
                "website": website,
                "lat": el_lat,
                "lng": el_lng,
                "osm_url": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
                "dir_url": (
                    "https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route="
                    f"{lat}%2C{lng}%3B{el_lat}%2C{el_lng}"
                ),
                "dist_km": dist_km,
            })

        results.sort(key=lambda item: item["dist_km"])
        return results

    @bp.route("/api/wellness/osm/geocode")
    @login_required
    def api_osm_geocode():
        """
        Convert a free-text location (city / area / pincode) into WGS84
        coordinates using Nominatim.  Results are cached in-process.
        No location data is stored in the database.
        """
        raw_q = (request.args.get("q") or "").strip()
        if len(raw_q) < 2 or len(raw_q) > 160:
            return jsonify({"ok": False, "error": "Please enter a city, area, or postcode (2–160 characters)."}), 400

        cache_key = raw_q.lower()
        cached = _cached_nominatim(cache_key)
        if cached:
            return jsonify({"ok": True, **cached})

        try:
            # Serialise requests and keep at least ~1 second between them, as
            # required by the public Nominatim usage policy.
            with _nominatim_lock:
                elapsed = time.monotonic() - _nominatim_last_request[0]
                if elapsed < 1.05:
                    time.sleep(1.05 - elapsed)
                _nominatim_last_request[0] = time.monotonic()
                resp = requests.get(
                    OSM_NOMINATIM_URL,
                    params={"q": raw_q, "format": "json", "limit": 1, "addressdetails": 0},
                    headers={
                        "User-Agent": OSM_USER_AGENT,
                        "Accept-Language": "en",
                    },
                    timeout=10,
                )
        except requests.Timeout:
            return jsonify({"ok": False, "error": "Nominatim geocoding request timed out. Please try again in a moment."}), 504
        except requests.RequestException:
            return jsonify({"ok": False, "error": "Unable to reach the Nominatim geocoding service. Check server connectivity."}), 503

        if resp.status_code == 429:
            return jsonify({"ok": False, "error": "Geocoding rate limit reached. Please wait a moment before searching again."}), 429
        if not resp.ok:
            return jsonify({"ok": False, "error": f"Nominatim returned status {resp.status_code}."}), 502

        try:
            results = resp.json()
        except ValueError:
            return jsonify({"ok": False, "error": "Invalid response from Nominatim."}), 502

        if not results:
            return jsonify({"ok": False, "error": f"No location found for \"{raw_q}\". Try a different city name, area, or postcode."})

        hit = results[0]
        payload = {
            "lat": float(hit["lat"]),
            "lng": float(hit["lon"]),
            "display_name": (hit.get("display_name") or raw_q)[:160],
        }
        _store_nominatim(cache_key, payload)
        return jsonify({"ok": True, **payload})


    @bp.route("/api/wellness/osm/search")
    @login_required
    def api_osm_search():
        """
        Server-side proxy to Overpass API (New).  Builds a targeted
        QL query for healthcare nodes/ways/relations around a coordinate,
        then normalises the results.  No results are stored server-side.
        """
        raw_lat = request.args.get("lat", "")
        raw_lng = request.args.get("lng", "")
        try:
            lat = float(raw_lat)
            lng = float(raw_lng)
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Valid latitude and longitude are required."}), 400
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
            return jsonify({"ok": False, "error": "Coordinates are out of valid geographic range."}), 400

        try:
            radius_m = int(request.args.get("radius", 10000))
        except (TypeError, ValueError):
            radius_m = 10000
        radius_m = max(1000, min(radius_m, 50000))

        category = (request.args.get("category") or "all").strip().lower()
        allowed_cats = {
            "all", "hospital", "clinic", "doctor",
            "neurologist", "neurosurgeon", "neuro_oncologist",
        }
        if category not in allowed_cats:
            category = "all"

        cache_key = f"{lat:.5f},{lng:.5f}|{radius_m}|{category}"
        cached = _cached_overpass(cache_key)
        if cached:
            return jsonify({**cached, "cached": True})

        # Build the Overpass QL query.
        # We search amenity and healthcare tags; specialist sub-types use
        # healthcare:speciality because OSM does not have dedicated top-level
        # amenity values for every sub-specialty.
        r = radius_m
        c = f"{lat},{lng}"

        # Every filter requires a name because the UI never invents labels for
        # unnamed objects. This also keeps the Overpass response smaller.
        if category == "hospital":
            type_filter = '["amenity"="hospital"]["name"]'
            hc_filter   = '["healthcare"="hospital"]["name"]'
        elif category == "clinic":
            type_filter = '["amenity"~"^(clinic|doctors)$"]["name"]'
            hc_filter   = '["healthcare"~"^(clinic|centre)$"]["name"]'
        elif category == "doctor":
            type_filter = '["amenity"="doctors"]["name"]'
            hc_filter   = '["healthcare"="doctor"]["name"]'
        elif category == "neurologist":
            type_filter = '["healthcare:speciality"~"neurology"]["name"]'
            hc_filter   = '["speciality"~"neurology"]["name"]'
        elif category == "neurosurgeon":
            type_filter = '["healthcare:speciality"~"neurosurgery"]["name"]'
            hc_filter   = '["speciality"~"neurosurgery"]["name"]'
        elif category == "neuro_oncologist":
            type_filter = '["healthcare:speciality"~"neuro.oncology|oncology"]["name"]'
            hc_filter   = '["speciality"~"oncology"]["name"]'
        else:  # "all"
            type_filter = '["amenity"~"^(hospital|doctors|clinic)$"]["name"]'
            hc_filter   = '["healthcare"~"^(hospital|doctor|clinic|centre|health_centre)$"]["name"]'

        overpass_query = f"""
[out:json][timeout:25];
(
  nwr{type_filter}(around:{r},{c});
  nwr{hc_filter}(around:{r},{c});
);
out body center 60;
""".strip()

        body = None
        failures: list[str] = []
        # Keep the total time across mirrors inside the browser's request
        # budget so a slow/dead mirror cannot block every fallback.
        deadline = time.monotonic() + 100
        for index, endpoint in enumerate(_overpass_urls):
            # The canonical instance is retried once on transient overload:
            # Overpass explicitly asks clients to back off and retry.
            max_tries = 2 if index == 0 else 1
            for try_no in range(max_tries):
                remaining = deadline - time.monotonic()
                if remaining < 5:
                    failures.append("timeout")
                    break
                # The canonical endpoint is allowed more time because the public
                # instance often queues heavy geospatial queries for tens of seconds.
                attempt_timeout = min(40 if index == 0 else 30, remaining)
                try:
                    resp = requests.post(
                        endpoint,
                        data={"data": overpass_query},
                        headers={"User-Agent": OSM_USER_AGENT},
                        timeout=attempt_timeout,
                    )
                except requests.Timeout:
                    failures.append("timeout")
                    break
                except requests.RequestException:
                    failures.append("network")
                    break

                if resp.status_code == 429:
                    failures.append("rate limit")
                    if try_no + 1 < max_tries:
                        backoff = min(3.0 * (try_no + 1), max(0.0, deadline - time.monotonic() - 5))
                        if backoff > 0:
                            time.sleep(backoff)
                        continue
                    break
                if resp.status_code >= 500:
                    # Capacity/queue errors (502/503/504) will not clear within a
                    # couple of seconds, so move on to the next mirror instead of
                    # making the user wait through another full timeout.
                    failures.append(f"status {resp.status_code}")
                    break
                if not resp.ok:
                    return jsonify({"ok": False, "error": f"Overpass API returned status {resp.status_code}. Try again later."}), 502

                try:
                    candidate = resp.json()
                except ValueError:
                    failures.append("invalid response")
                    break

                if not isinstance(candidate, dict):
                    failures.append("invalid response")
                    break
                if candidate.get("elements") is None and candidate.get("remark"):
                    # Overpass reports runtime timeouts/errors inside a 200 response.
                    failures.append("query error")
                    break
                body = candidate
                break
            if body is not None:
                break

        if body is None:
            stale = _stale_overpass(cache_key)
            if stale:
                return jsonify({
                    **stale,
                    "cached": True,
                    "stale": True,
                    "notice": "The live Overpass lookup is busy right now; showing results cached earlier in this session.",
                })

            # Live secondary source: bounded Nominatim POI search. This keeps
            # the feature useful while the public Overpass instances are down.
            try:
                fallback_results = _nominatim_healthcare_search(lat, lng, radius_m, category)
            except requests.RequestException:
                fallback_results = None
            if fallback_results is not None:
                payload = {
                    "ok": True,
                    "count": len(fallback_results),
                    "lat": lat,
                    "lng": lng,
                    "radius_m": radius_m,
                    "category": category,
                    "results": fallback_results,
                    "source": "OpenStreetMap contributors via Nominatim fallback",
                    "message": (
                        None
                        if fallback_results
                        else "No healthcare locations found in this area on OpenStreetMap. Try a larger radius or a different location."
                    ),
                    "notice": "The live Overpass API is busy right now, so these results come from OpenStreetMap's Nominatim search instead.",
                }
                _store_overpass(cache_key, payload)
                return jsonify(payload)

            if failures and all(reason == "rate limit" for reason in failures):
                return jsonify({"ok": False, "error": "Overpass API rate limit reached. Please wait a moment before searching again."}), 429
            if failures and "network" in failures and "timeout" not in failures:
                return jsonify({
                    "ok": False,
                    "error": "Unable to reach the Overpass API mirrors. Check your server's internet connection.",
                }), 503
            return jsonify({
                "ok": False,
                "error": "Overpass API is temporarily busy or timed out on all public mirrors. Please try again shortly or use a smaller radius.",
            }), 504

        elements = body.get("elements") or []

        seen_ids: set = set()
        results = []

        for el in elements:
            el_id = f"{el.get('type','?')}/{el.get('id','?')}"
            if el_id in seen_ids:
                continue
            seen_ids.add(el_id)

            tags = el.get("tags") or {}
            name = (tags.get("name") or "").strip()
            if not name:
                continue  # Skip unnamed POIs — do not invent names.

            # Coordinates: nodes have lat/lon directly; ways/relations expose
            # a "center" object when queried with "out center".
            if el.get("type") == "node":
                el_lat = el.get("lat")
                el_lng = el.get("lon")
            else:
                center = el.get("center") or {}
                el_lat = center.get("lat")
                el_lng = center.get("lon")

            # Pick the most descriptive type label available from OSM tags.
            amenity     = tags.get("amenity", "")
            healthcare  = tags.get("healthcare", "")
            speciality  = (
                tags.get("healthcare:speciality")
                or tags.get("speciality")
                or tags.get("medical_system")
                or ""
            )
            if speciality:
                type_label = speciality.replace(";", " · ").replace("_", " ").title()
            elif healthcare:
                type_label = {
                    "centre": "Healthcare Centre",
                    "health_centre": "Healthcare Centre",
                    "doctor": "Doctor",
                    "hospital": "Hospital",
                    "clinic": "Clinic",
                }.get(healthcare.strip().lower(), healthcare.replace("_", " ").title())
            elif amenity:
                type_label = amenity.replace("_", " ").title()
            else:
                type_label = "Healthcare Facility"

            # Address — assemble from addr:* tags when available.
            addr_parts = []
            for addr_key in ("addr:housenumber", "addr:street", "addr:suburb",
                             "addr:city", "addr:state", "addr:postcode"):
                v = tags.get(addr_key, "")
                if v:
                    addr_parts.append(v)
            address = ", ".join(addr_parts) or None

            phone   = (tags.get("phone") or tags.get("contact:phone") or "").strip() or None
            website = (tags.get("website") or tags.get("contact:website") or "").strip() or None
            # Validate website scheme to prevent javascript: or data: URIs.
            if website and not website.startswith(("http://", "https://")):
                website = None

            osm_url = f"https://www.openstreetmap.org/{el.get('type','node')}/{el.get('id','')}"
            # Route from the searched coordinates to the facility using OSM's
            # free directions service (no key required).
            dir_url = (
                "https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route="
                f"{lat}%2C{lng}%3B{el_lat}%2C{el_lng}"
                if el_lat is not None and el_lng is not None
                else None
            )

            dist_km = None
            if el_lat is not None and el_lng is not None:
                dist_km = _haversine_km(lat, lng, float(el_lat), float(el_lng))

            results.append({
                "osm_id":     f"{el.get('type','?')}/{el.get('id','?')}",
                "name":       name,
                "type_label": type_label,
                "address":    address,
                "phone":      phone,
                "website":    website,
                "lat":        el_lat,
                "lng":        el_lng,
                "osm_url":    osm_url,
                "dir_url":    dir_url,
                "dist_km":    dist_km,
            })

        # Sort by distance (closest first).
        results.sort(key=lambda x: x["dist_km"] if x["dist_km"] is not None else 9999.0)

        payload = {
            "ok": True,
            "count": len(results),
            "lat": lat,
            "lng": lng,
            "radius_m": radius_m,
            "category": category,
            "results": results,
            "source": "OpenStreetMap contributors via Overpass API",
            "message": (
                None
                if results
                else "No healthcare locations found in this area on OpenStreetMap. Try a larger radius or a different location."
            ),
        }
        _store_overpass(cache_key, payload)
        return jsonify(payload)

    return bp
