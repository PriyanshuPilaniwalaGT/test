from app.services.service_now.config import Settings
from app.services.service_now.client import IncidentLookup
from app.services.twilio_service import TwilioCaller
from app.services.queue_service import process_incident
from app.utils.logger import setup_logging


setup_logging()

settings = Settings.from_env()

with IncidentLookup(settings) as lookup:
    incidents = lookup.get_priority_incidents()

if not incidents:
    print("No matching P1/P2 incidents found.")
    raise SystemExit(0)

incident = incidents[0]

caller = TwilioCaller()

result = process_incident(
    incident=incident,
    caller=caller,
)

print("\nQueue result:")
print(result)