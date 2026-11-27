import json
import re

from app import config

LEVEL_KEYS = ["first_level_pocs", "second_level_pocs", "third_level_pocs", "fourth_level_pocs"]
PHONE_PATTERN = re.compile(r"^\+[1-9]\d{7,14}$")

class HierarchyError(Exception):
    """Hierarchy is missing or Invaild"""

def load_hierarchy(assignment_group: str) -> dict:
    path = config.HIERARCHY_DIR / f"{assignment_group}.json"

    try:
        text = path.read_text(encoding="utf-8-sig")
    except FileNotFoundError:
        raise HierarchyError(f"Hierarchy file not found for assignment group: {assignment_group}") from None
    except UnicodeDecodeError:
        raise HierarchyError(f"{path.name} is not saved as UTF-8")
    except OSError as e:
        raise HierarchyError(f"Cannot read {path.name}: {e}")

    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        raise HierarchyError(f"{path.name} is not valid JSON: {e}") from None

    if not isinstance(data, dict):
        raise HierarchyError(f"{path.name} the file must contain a JSON object")

    return validate_hierarchy(data, path.name)


def validate_hierarchy(data: dict, filename: str) -> dict:
    errors = []

    group_dl = data.get("group_dl")
    if not group_dl or "@" not in str(group_dl):
        errors.append("'group_dl' must be an email address")

    levels = {}
    for number, key in enumerate(LEVEL_KEYS, start=1):
        people = []
        for entry in data.get(key, []):
            if not isinstance(entry, list) or len(entry) != 3:
                errors.append(f"{key}: each entry must be [name, email, phone], got {entry}")
                continue
            name, email, phone = entry
            if not name:
                errors.append(f"{key}: an entry has no name")
            if "@" not in str(email):
                errors.append(f"{key}: email for '{name}' is not valid: {email!r}")
            if not isinstance(phone, str) or not PHONE_PATTERN.match(phone):
                errors.append(f"{key}: phone for '{name}' must be a quoted string like \"+919876543210\", got {phone!r}")
            people.append({"name": name, "email": email, "phone": phone})
        if people:
            levels[number] = people

    if 1 not in levels:
        errors.append("'first_level_pocs' needs at least one person")

    if errors:
        raise HierarchyError(f"{filename}: " + "; ".join(errors))

    return {"group_dl": group_dl, "levels": levels}