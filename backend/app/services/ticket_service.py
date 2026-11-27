from app.db.database import db_session
from app.utils.logger import get_logger

logger = get_logger(__name__)


def get_ticket_by_sys_id(ticket_sys_id: str) -> dict | None:
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT * FROM ticket_details
            WHERE ticket_sys_id = ?
            """,
            (ticket_sys_id,),
        ).fetchone()

    return dict(row) if row else None


def insert_ticket(incident: dict[str, str]) -> int:
    with db_session() as conn:
        cursor = conn.execute(
        """
        INSERT INTO ticket_details(
            ticket_sys_id,
            ticket_id,
            short_description,
            assignment_group,
            ticket_type,
            ticket_state,
            ticket_created_date
        )
        VALUES(?, ?, ?, ?, ?, ?, ?)
        """,(
            incident["sys_id"],
            incident["number"],
            incident["short_description"],
            incident["assignment_group"],
            incident["priority"],
            incident["state"],
            incident["opened_at"],
        ),
    )

    return cursor.lastrowid

def process_ticket(incident: dict[str, str]) -> tuple[int, bool]:
    existing_ticket = get_ticket_by_sys_id(incident["sys_id"])

    if existing_ticket:
        logger.info(
            "Ticket already exists; skipping insert: ticket=%s",
            incident["number"],
        )
        return existing_ticket["id"], False

    row_id = insert_ticket(incident)

    logger.info(
        "New ticket inserted: ticket=%s db_id=%s assignment_group=%s",
        incident["number"],
        row_id,
        incident["assignment_group"],
    )
    return row_id, True