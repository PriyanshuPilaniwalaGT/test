from app.services.service_now.config import Settings
from app.services.service_now.client import IncidentLookup
from app.services.ticket_service import process_ticket
from app.db.database import get_connection


settings = Settings.from_env()

with IncidentLookup(settings) as lookup:
    incidents = lookup.get_priority_incidents()

if not incidents:
    print("No active P1/P2 incidents found.")
    raise SystemExit(0)

incident = incidents[0]

row_id, inserted = process_ticket(incident)

print("ServiceNow ticket:")
print(incident)

print("Ticket:", incident["number"])
print("Database row ID:", row_id)
print("New ticket inserted:", inserted)

conn = get_connection()

row = conn.execute(
    "SELECT * FROM ticket_details WHERE id = ?",
    (row_id,),
).fetchone()

conn.close()

print("\nDatabase ticket:")
print(dict(row))