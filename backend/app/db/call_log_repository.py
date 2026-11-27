import sqlite3
from app.services.caller import CallResult
from app.services.caller import FINAL_STATUSES

def save_call_result(conn: sqlite3.Connection, 
                    ticket_id: int, 
                    person: dict,
                    result: CallResult) -> int:

    if not result.call_id:
        raise ValueError("Completed call result must have a Twilio call ID")

    if result.status not in FINAL_STATUSES:
        raise ValueError(f"Invalid final call status: {result.status}")

    cursor = conn.execute(
        """
        INSERT INTO call_logs(
            ticket_id,
            twilio_call_id, 
            call_to_name,
            call_to_phone,
            call_ack_status,
            resource_level
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            ticket_id,
            result.call_id,
            person["name"],
            person["phone"],
            result.status,
            person["level"]
        )
    )

    return cursor.lastrowid


def update_call_status(
    conn: sqlite3.Connection,
    twilio_call_id: str,
    status: str,
) -> None:

    if status not in FINAL_STATUSES:
        raise ValueError(f"Invalid call status: {status}")

    cursor = conn.execute(
        """
        UPDATE call_logs
        SET call_ack_status = ?
        WHERE twilio_call_id = ?
        """,
        (status, twilio_call_id),
    )

    if cursor.rowcount == 0:
        raise ValueError(
            f"No call log found for Twilio call ID: {twilio_call_id}"
        )