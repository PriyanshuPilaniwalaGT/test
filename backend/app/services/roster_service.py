import csv
from datetime import date, datetime, timedelta, timezone
import re

from app import config

IST = timezone(timedelta(hours=5, minutes=30))

PHONE_PATTERN = re.compile(r"^\+[1-9]\d{7,14}$")

REQUIRED_COLUMNS = [
    "date",
    "resource_name",
    "resource_email",
    "resource_phone",
    "backup_resource_name",
    "backup_resource_email",
    "backup_resource_phone",
]

DATE_FORMAT = "%d/%m/%y"

class RosterError(Exception):
    """The roster file is missing or invalid."""

def _text(value) -> str:
    return "" if value is None else str(value).strip()

def _parse_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = _text(value).rstrip(":").strip()
    try:
        return datetime.strptime(_text(value), DATE_FORMAT).date()
    except ValueError:
        pass
    return None

def _find_roster_file(assignment_group: str):
    for ext in (".csv", ".xlsx"):
        path = config.ROSTER_DIR / f"{assignment_group}{ext}"
        if path.exists():
            return path
    raise RosterError(f"No roster file (.csv or .xlsx) for group '{assignment_group}' in {config.ROSTER_DIR}")

def _read_table(path):
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.reader(f))
        
    from openpyxl import load_workbook

    wb = load_workbook(path, read_only=True, data_only=True)
    try:
        return [list(row) for row in wb.active.iter_rows(values_only=True)]
    finally:
        wb.close()

def _person(name: str, email: str, phone: str):
    if not (name or email or phone):
        return None
    return {"name": name, "email": email.lower(), "phone": phone}

def _phone_problem(person, role: str, line_no: int):
    if not PHONE_PATTERN.match(person["phone"]):
        return (f"row {line_no}: {role} phone for '{person['name']}' must include the country code, "
                f"like +919876543210, got '{person['phone']}'")
    return None

def load_roster(assignment_group: str) -> dict:
    path = _find_roster_file(assignment_group)
    try:
        table = _read_table(path)
    except (OSError, UnicodeDecodeError) as e:
        raise RosterError(f"Cannot read {path.name}: {e}") from None

    if not table:
        raise RosterError(f"{path.name} is empty")

    names = [_text(h).lower() for h in table[0]]
    errors = [f"missing column '{c}'" for c in REQUIRED_COLUMNS if c not in names]
    errors += [f"unknown column '{n}'" for n in names if n and n not in REQUIRED_COLUMNS]

    if errors:
        raise RosterError(f"{path.name}: " + "; ".join(errors))

    index = {name: i for i, name in enumerate(names) if name}
    days = {}

    for line_no, row in enumerate(table[1:], start=2):
        if not any(_text(c) for c in row):
            continue

        def get(col):
            i = index[col]
            return _text(row[i]) if i < len(row) else ""

        raw_date = row[index["date"]] if index["date"] < len(row) else None
        day = _parse_date(raw_date)
        if day is None:
            errors.append(f"row {line_no}: date '{_text(raw_date)}' is not in DD/MM/YY format, like 21/11/26")
            continue
        if day in days:
            errors.append(f"row {line_no}: date {day:%d/%m/%y} appears more than once")
            continue

        primary = _person(get("resource_name"), get("resource_email"), get("resource_phone"))
        backup = _person(get("backup_resource_name"), get("backup_resource_email"), get("backup_resource_phone"))
        if primary is None:
            errors.append(f"row {line_no}: no primary resource for {day:%d/%m/%y}")
            continue

        problems = [_phone_problem(primary, "primary", line_no)]
        if backup is not None:
            problems.append(_phone_problem(backup, "backup", line_no))
        problems = [p for p in problems if p]
        if problems:
            errors.extend(problems)
            continue
        days[day] = {"primary": primary, "backup": backup}
        

    if errors:
        raise RosterError(f"{path.name}: " + "; ".join(errors))
    return days

def today_ist(now: datetime | None = None) -> date:
    moment = datetime.now(IST) if now is None else now.astimezone(IST)
    return moment.date()

def get_roster_for_date(assignment_group: str, day: date | None = None):
    if day is None:
        day = today_ist()
    return load_roster(assignment_group).get(day)

def get_call_order(assignment_group: str, day: date | None = None) -> list[dict]:
    entry = get_roster_for_date(assignment_group, day)
    if entry is None:
        return []
    order = [{**entry["primary"], "role": "primary"}]
    if entry["backup"] is not None:
        order.append({**entry["backup"], "role": "backup"})
    return order