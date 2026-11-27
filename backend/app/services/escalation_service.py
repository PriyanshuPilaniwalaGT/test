from datetime import date

from app.services.hierarchy_service import load_hierarchy
from app.services.roster_service import RosterError, get_call_order
from app.db.call_log_repository import save_call_result
from app.services.caller import Caller, CallResult
from app.db.database import db_session
from app.utils.logger import get_logger, log_call_attempt, log_call_result

MAX_ATTEMPTS_PER_LEVEL = 3

logger = get_logger(__name__)

def _group_by_level(steps: list[dict]) -> dict[int, list[dict]]:
    levels = {}

    for person in steps:
        level = person["level"]
        levels.setdefault(level, []).append(person)

    return levels

def _call_resource(
    ticket_id: int,
    person: dict,
    level: int,
    # attempt: int,
    message: str,
    caller: Caller,
) -> CallResult:
    
    log_call_attempt(logger, ticket_id, level, 
                    #  attempt, 
                     person)

    result = caller.place_call(
        phone=person["phone"],
        message=message,
    )

    log_call_result(
        logger, ticket_id, level, 
        # attempt, 
        person, result.status,
    )

    with db_session() as conn:
        save_call_result(
            conn=conn,
            ticket_id=ticket_id,
            person=person,
            result=result,
        )

    return result

def _execute_level2(
    ticket_id: int,
    level: int,
    people: list[dict],
    message: str,
    caller: Caller,
) -> dict | None:
    
    rejected = set()

    for attempt in range(1, MAX_ATTEMPTS_PER_LEVEL + 1):

        for person in people:

            person_key = person["email"].lower()

            if person_key in rejected:
                continue

            result = _call_resource(
                ticket_id=ticket_id,
                person=person,
                level=level,
                attempt=attempt,
                message=message,
                caller=caller,
            )

            if result.status == "ACKNOWLEDGED":
                return person

            if result.status == "REJECTED":
                rejected.add(person_key)

                logger.info(
                    "Resource rejected ticket; excluding from further retries: "
                    "ticket_id=%s level=%s name=%s",
                    ticket_id,
                    level,
                    person["name"],
                )
            
    return None

def _execute_level(
    ticket_id: int,
    level: int,
    people: list[dict],
    message: str,
    caller: Caller,
) -> dict | None:
    

    for person in people:

        result = _call_resource(
            ticket_id=ticket_id,
            person=person,
            level=level,
            message=message,
            caller=caller,
        )

        if result.status == "ACKNOWLEDGED":
            return person
            
    return None


def build_call_plan(assignment_group: str, day: date | None = None) -> dict:
    hierarchy = load_hierarchy(assignment_group)
    warnings = []

    try:
        roster_people = get_call_order(assignment_group, day)
        # print(roster_people)
    except RosterError as e:
        roster_people = []
        warnings.append(f"Roster unavailable, using the hierarchy's level 1: {e}")

    steps = []
    if roster_people:
        steps += [{**p, "level": 1} for p in roster_people]
    else:
        if not warnings:
            warnings.append("Nobody is rostered for this date, using the hierarchy's level 1")
        steps += [{**p, "level": 1, "role": "pool"} for p in hierarchy["levels"].get(1, [])]

    for level in (2, 3, 4):
        steps += [{**p, "level": level, "role": "escalation"} for p in hierarchy["levels"].get(level, [])]

    seen, unique = set(), []
    for step in steps:
        key = step["email"].lower()
        if key not in seen:
            seen.add(key)
            unique.append(step)

    return {"group_dl": hierarchy["group_dl"], "steps": unique, "warnings": warnings}

def execute_escalation(
        ticket_id: int,
        assignment_group: str,
        message: str,
        caller: Caller) -> dict:

    plan = build_call_plan(assignment_group)

    logger.info(
        "Starting escalation: ticket_id=%s assignment_group=%s",
        ticket_id, assignment_group,
    )

    for warning in plan["warnings"]:
            logger.warning(
                "Call plan warning: ticket_id=%s warning=%s",
                ticket_id, warning,
            )
        
    levels = _group_by_level(plan["steps"])

    for level in sorted(levels):
        acknowledged_by = _execute_level(
            ticket_id=ticket_id,
            level=level,
            people=levels[level],
            message=message,
            caller=caller
        )

        if acknowledged_by:
            logger.info(
                "Escalation acknowledged: ticket_id=%s level=%s name=%s",
                ticket_id, level, acknowledged_by["name"]
            )

            return {
                "status": "ACKNOWLEDGED",
                "acknowledged_by": acknowledged_by,
                "group_dl": plan["group_dl"]
            }

    logger.warning(
            "Escalation exhausted: ticket_id=%s assignment_group=%s",
            ticket_id,
            assignment_group,
        )
            
    return {
        "status": "EXHAUSTED",
        "acknowledged_by": None,
        "group_dl": plan["group_dl"]
    }

