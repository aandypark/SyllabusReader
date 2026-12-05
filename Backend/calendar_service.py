import base64
import hashlib
import json
import logging
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


UNKNOWN_VALUES = {"", "unknown", "none", "null"}
WEEKDAY_CODES = {
    "monday": "MO",
    "tuesday": "TU",
    "wednesday": "WE",
    "thursday": "TH",
    "friday": "FR",
    "saturday": "SA",
    "sunday": "SU",
}


def _known(value):
    return value is not None and str(value).strip().lower() not in UNKNOWN_VALUES


def _as_date(value):
    if not _known(value):
        return None
    try:
        return date.fromisoformat(str(value).strip())
    except ValueError:
        return None


def _as_time(value):
    if not _known(value):
        return None
    try:
        return time.fromisoformat(str(value).strip())
    except ValueError:
        return None


def _zone(value):
    if not _known(value):
        return None
    try:
        return ZoneInfo(str(value).strip())
    except (ZoneInfoNotFoundError, ValueError):
        return None


def _resolve_zone(record, schedule_zone, browser_time_zone):
    for value in (record.get("time_zone"), schedule_zone, browser_time_zone):
        if _known(value):
            # Do not silently replace a provided but invalid IANA time-zone value.
            return _zone(value)
    return None


def _day_codes(days):
    if not isinstance(days, list):
        return []
    codes = set()
    for day in days:
        normalized = str(day).strip().lower()
        if not normalized:
            continue
        full_day = next(
            (name for name in WEEKDAY_CODES if name.startswith(normalized[:3])),
            None,
        )
        if full_day:
            codes.add(WEEKDAY_CODES[full_day])
    return [code for code in ("MO", "TU", "WE", "TH", "FR", "SA", "SU") if code in codes]


def _stable_event_id(course, source_key):
    identity = "|".join((
        str(course.get("number", "")),
        str(course.get("name", "")),
        str(course.get("semester", "")),
        source_key,
    )).lower()
    digest = base64.b32hexencode(hashlib.sha256(identity.encode("utf-8")).digest())
    # Google event IDs use lowercase base32hex characters (a-v and 0-9).
    return "a" + digest.decode("ascii").lower().rstrip("=")


def _description(record, course_name):
    parts = []
    if _known(course_name):
        parts.append(f"Course: {course_name}")
    for key in ("date_text", "notes"):
        value = record.get(key)
        if _known(value):
            parts.append(str(value).strip())
    return "\n\n".join(parts)


def _base_event(record, course, source_key, title):
    event = {
        "id": _stable_event_id(course, source_key),
        "summary": title,
    }
    location = record.get("location")
    if _known(location):
        event["location"] = str(location).strip()
    description = _description(record, course.get("name"))
    if description:
        event["description"] = description
    if str(record.get("date_status", "")).lower() == "tentative":
        event["status"] = "tentative"
    return event


def _recurrence_until(end_date, zone):
    local_end = datetime.combine(end_date, time(23, 59, 59), tzinfo=zone)
    utc_end = local_end.astimezone(timezone.utc)
    return utc_end.strftime("%Y%m%dT%H%M%SZ")


def _event_times(record):
    start_raw = record.get("start_time")
    end_raw = record.get("end_time")
    start_missing = not _known(start_raw)
    end_missing = not _known(end_raw)
    if start_missing and end_missing:
        return "all_day", None, None
    if start_missing != end_missing:
        return "invalid", None, None
    start_time = _as_time(start_raw)
    end_time = _as_time(end_raw)
    if not start_time or not end_time or end_time <= start_time:
        return "invalid", None, None
    return "timed", start_time, end_time


def _single_event(record, course, source_key, title, default_zone):
    event_date = _as_date(record.get("date"))
    if not event_date:
        return None, "missing or invalid date"

    time_kind, start_time, end_time = _event_times(record)
    if time_kind == "invalid":
        return None, "only one time is present, or the time range is invalid"

    zone = _resolve_zone(record, default_zone, "")
    event = _base_event(record, course, source_key, title)
    if time_kind == "all_day":
        event["start"] = {"date": event_date.isoformat()}
        event["end"] = {"date": (event_date + timedelta(days=1)).isoformat()}
    else:
        if not zone:
            return None, "missing or invalid time zone"
        event["start"] = {
            "dateTime": datetime.combine(event_date, start_time).isoformat(timespec="seconds"),
            "timeZone": zone.key,
        }
        event["end"] = {
            "dateTime": datetime.combine(event_date, end_time).isoformat(timespec="seconds"),
            "timeZone": zone.key,
        }
    return event, None


def _recurring_event(record, course, source_key, title, default_zone):
    day_codes = _day_codes(record.get("days"))
    start_date = _as_date(record.get("start_date"))
    end_date = _as_date(record.get("end_date"))
    if not day_codes:
        return None, "missing or invalid recurrence weekdays"
    if not start_date or not end_date or end_date < start_date:
        return None, "missing or invalid recurrence date range"
    if not any(
        WEEKDAY_CODES[(start_date + timedelta(days=offset)).strftime("%A").lower()] in day_codes
        for offset in range(min((end_date - start_date).days + 1, 7))
    ):
        return None, "date range contains no selected weekday"
    if WEEKDAY_CODES[ start_date.strftime("%A").lower() ] not in day_codes:
        return None, "start date must be the first occurrence on a selected weekday"

    time_kind, start_time, end_time = _event_times(record)
    if time_kind == "invalid":
        return None, "only one time is present, or the time range is invalid"
    zone = _resolve_zone(record, default_zone, "")
    if not zone:
        return None, "missing or invalid time zone for recurring event"

    event = _base_event(record, course, source_key, title)
    until = _recurrence_until(end_date, zone)
    event["recurrence"] = [
        f"RRULE:FREQ=WEEKLY;BYDAY={','.join(day_codes)};UNTIL={until}"
    ]
    if time_kind == "all_day":
        event["start"] = {"date": start_date.isoformat(), "timeZone": zone.key}
        event["end"] = {
            "date": (start_date + timedelta(days=1)).isoformat(),
            "timeZone": zone.key,
        }
    else:
        event["start"] = {
            "dateTime": datetime.combine(start_date, start_time).isoformat(timespec="seconds"),
            "timeZone": zone.key,
        }
        event["end"] = {
            "dateTime": datetime.combine(start_date, end_time).isoformat(timespec="seconds"),
            "timeZone": zone.key,
        }
    return event, None


def build_calendar_events(syllabus_data, browser_time_zone=""):
    """Return Google event resources and reasons for ignoring incomplete entries."""
    course = syllabus_data.get("course") or {}
    if not isinstance(course, dict):
        course = {}
    schedule = course.get("class_schedule") or {}
    if not isinstance(schedule, dict):
        schedule = {}
    default_zone = _resolve_zone({}, schedule.get("time_zone"), browser_time_zone)
    course_title = str(course.get("name", "")).strip()
    if not _known(course_title):
        course_title = "Class"

    events = []
    skipped = []

    def add(record, source_key, title, recurring=False):
        if not isinstance(record, dict):
            skipped.append({"source": source_key, "reason": "event data is not an object"})
            return
        if not _known(title):
            skipped.append({"source": source_key, "reason": "missing event title"})
            return
        if recurring:
            event, reason = _recurring_event(record, course, source_key, title, default_zone)
        else:
            event, reason = _single_event(record, course, source_key, title, default_zone)
        if reason:
            skipped.append({"source": source_key, "reason": reason})
        else:
            events.append(event)

    if isinstance(schedule, dict):
        add(schedule, "class_schedule", f"{course_title} Class", recurring=True)

    labs = syllabus_data.get("labs") or {}
    if isinstance(labs, dict):
        add(labs, "labs", f"{course_title} Lab", recurring=True)

    exams = syllabus_data.get("exams") or {}
    if isinstance(exams, dict):
        for exam_key, exam in exams.items():
            exam_title = exam.get("title") if isinstance(exam, dict) else None
            if not _known(exam_title):
                exam_title = exam_key.replace("_", " ").title()
            add(exam, f"exams.{exam_key}", f"{course_title} {exam_title}")

    for collection in ("quizzes", "deadlines", "office_hours"):
        records = syllabus_data.get(collection) or []
        if not isinstance(records, list):
            skipped.append({"source": collection, "reason": "event list is not an array"})
            continue
        for index, record in enumerate(records):
            title = record.get("title") if isinstance(record, dict) else None
            recurring = bool(record.get("days")) if isinstance(record, dict) else False
            if not _known(title):
                title = collection.replace("_", " ").rstrip("s").title()
            add(record, f"{collection}.{index}", f"{course_title} {title}", recurring)

    return events, skipped


def insert_calendar_events(service, events):
    """Insert events idempotently; stable IDs let repeat imports skip existing items."""
    created = []
    skipped = []
    failed = []
    for event in events:
        try:
            result = service.events().insert(
                calendarId="primary",
                body=event,
            ).execute()
            created.append({
                "summary": result.get("summary", event["summary"]),
                "htmlLink": result.get("htmlLink"),
            })
        except Exception as error:  # Google API errors carry status under resp.status.
            status = getattr(getattr(error, "resp", None), "status", None)
            if status == 409:
                skipped.append({"summary": event["summary"], "reason": "already imported"})
            else:
                reason = str(error)
                content = getattr(error, "content", None)
                if content:
                    try:
                        body = json.loads(content.decode("utf-8") if isinstance(content, bytes) else content)
                        api_error = body.get("error", {}) if isinstance(body, dict) else {}
                        if isinstance(api_error, dict):
                            reason = api_error.get("message") or reason
                            details = api_error.get("errors", [])
                            detail_messages = [
                                item.get("message") or item.get("reason")
                                for item in details
                                if isinstance(item, dict) and (item.get("message") or item.get("reason"))
                            ]
                            if detail_messages:
                                reason = f"{reason} ({'; '.join(detail_messages)})"
                    except (UnicodeDecodeError, json.JSONDecodeError, TypeError, AttributeError):
                        pass
                logging.getLogger(__name__).warning(
                    "Calendar insert failed for %s (HTTP %s); event fields: %s",
                    event.get("summary", "(untitled)"),
                    status,
                    {
                        key: event[key]
                        for key in ("id", "start", "end", "recurrence", "status")
                        if key in event
                    },
                )
                failed.append({"summary": event["summary"], "reason": reason[:500]})
    return created, skipped, failed
