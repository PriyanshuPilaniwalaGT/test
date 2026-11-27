from app.db.call_log_repository import save_call_result
from app.db.database import db_session
from app.services.caller import Caller
from app.services.escalation_service import build_call_plan
from app.services.ticket_service import process_ticket
from app.utils.logger import get_logger


logger = get_logger(__name__)


def process_incident(incident: dict[str, str], caller: Caller) -> dict:
    ticket_id, inserted = process_ticket(incident)

    if not inserted:
        logger.info(
            "Ticket already processed: ticket=%s",
            incident["number"],
        )

        return {
            "status": "SKIPPED",
            "ticket_id": ticket_id,
        }

    plan = build_call_plan(
        incident["assignment_group"]
    )

    if not plan["steps"]:
        logger.warning(
            "No call plan found: ticket=%s assignment_group=%s",
            incident["number"],
            incident["assignment_group"],
        )

        return {
            "status": "NO_CALL_PLAN",
            "ticket_id": ticket_id,
        }

    person = plan["steps"][0]

    message = (
        f"Critical incident {incident['number']}. "
        f"{incident['short_description']}. "
        f"Please check the incident."
    )

    result = caller.place_call(
        phone=person["phone"],
        message=message,
    )

    with db_session() as conn:
        call_log_id = save_call_result(
            conn=conn,
            ticket_id=ticket_id,
            person=person,
            result=result,
        )

    logger.info(
        "MVP call initiated: ticket=%s call_log_id=%s level=%s name=%s",
        incident["number"],
        call_log_id,
        person["level"],
        person["name"],
    )

    return {
        "status": result.status,
        "ticket_id": ticket_id,
        "call_log_id": call_log_id,
        "call_id": result.call_id,
        "called": person,
        "group_dl": plan["group_dl"],
    }