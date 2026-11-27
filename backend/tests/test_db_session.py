from app.db.database import db_session, get_connection

try:
    with db_session() as c:
        c.execute(
            """
            INSERT INTO ticket_details (
                ticket_sys_id,
                ticket_id,
                short_description,
                assignment_group,
                ticket_type,
                ticket_state,
                ticket_created_date
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "t1",
                "INC1",
                "Test incident",
                "IAM",
                "1 - Critical",
                "New",
                "2026-11-17 22:10:00",
            ),
        )
        raise ValueError("simulated failure")
except ValueError:
    pass

c = get_connection()
print("rows saved:", c.execute("SELECT COUNT(*) FROM ticket_details").fetchone()[0])
c.close()