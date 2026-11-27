from __future__ import annotations
from typing import Any
import httpx
import time

from .config import Settings
from .errors import ServiceNowError
from app.utils.logger import get_logger
from app.services.ticket_service import process_ticket

logger = get_logger(__name__)

POLL_INTERVAL_SECONDS = 60

INCIDENT_FIELDS = (
    "sys_id",
    "number",
    "short_description",
    "priority",
    "state",
    "opened_at",
    "assignment_group",
)
DISPLAY_FIELDS = {
    "priority",
    "state",
    "assignment_group",
}


class IncidentLookup:
    def __init__(self, settings: Settings, *, transport: httpx.BaseTransport | None = None) -> None:
        self.settings = settings
        self._http = httpx.Client(
            base_url=settings.base_url,
            timeout=30,
            transport=transport,
        )

    def __enter__(self) -> IncidentLookup:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def close(self) -> None:
        self._http.close()

    def get_priority_incidents(self) -> list[dict[str, str]]:
        token = self._get_token()

        response = self._http.get(
            "/api/now/table/incident",
            params={
                "sysparm_query": f"active=true^assignment_group.name IN {self.settings.assignment_group}",
                "sysparm_fields": ",".join(INCIDENT_FIELDS),
                "sysparm_display_value": "all",
                "sysparm_exclude_reference_link": "true",
            },
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        )

        payload = self._read_json(response, "Incident lookup")
        records = payload.get("result")

        print(records)

        if not isinstance(records, list):
            raise ServiceNowError(
                "Priority incident lookup response did not contain a result list"
            )
    
        incidents: list[dict[str, str]] = []

        for record in records:
            if not isinstance(record, dict):
                raise ServiceNowError(
                    "Priority incident lookup returned an invalid record"
                )
            
            incidents.append(self._normalize_record(record))

        logger.info(
            "ServiceNow incidents fetched: count=%s",
            len(incidents),
        )
        
        return incidents

    def _get_token(self) -> str:
            response = self._http.post(
                self.settings.token_path,
                data={
                    "grant_type": "client_credentials",
                    "client_id": self.settings.client_id,
                    "client_secret": self.settings.client_secret,
                },
                headers={"Accept": "application/json"},
            )
            payload = self._read_json(response, "Token request", allowed_statuses=(200, 201))
            token = payload.get("access_token") or payload.get("token")
            if not isinstance(token, str) or not token:
                raise ServiceNowError("Token response did not contain an access token")
            
            return token
    
    @staticmethod
    def _read_json(
        response: httpx.Response,
        what: str,
        *,
        allowed_statuses: tuple[int, ...] = (200,),
    ) -> dict[str, Any]:
        if response.status_code not in allowed_statuses:
            logger.error(
                "ServiceNow request failed: operation=%s status_code=%s",
                what,
                response.status_code,
            )
            
            raise ServiceNowError(f"{what} returned HTTP {response.status_code}")
        try:
            payload = response.json()
        except ValueError as exc:
            logger.error(
                "ServiceNow returned non-JSON response: operation=%s",
                what,
            )
            raise ServiceNowError(f"{what} returned a non-JSON response") from exc
        
        if not isinstance(payload, dict):
            raise ServiceNowError(f"{what} returned an invalid JSON response")
        
        return payload

    @staticmethod
    def _normalize_record(record: dict[str, Any]) -> dict[str, str]:
        incident: dict[str, str] = {}

        for field in INCIDENT_FIELDS:
            value = record.get(field)
        
            if isinstance(value, dict):
                key = "display_value" if field in DISPLAY_FIELDS else "value"
                value = value.get(key)
        
            incident[field] = "" if value is None else str(value)

        return incident
    

def poll_once(lookup: IncidentLookup) -> None:
    incidents = lookup.get_priority_incidents()

    logger.info(
        "ServiceNow poll completed: incidents_found=%s",
        len(incidents),
    )

    for incident in incidents:
        ticket_id, inserted = process_ticket(incident)

        if not inserted:
            continue

        logger.info(
            "New ticket detected by poller: ticket=%s db_id=%s",
            incident["number"],
            ticket_id,
        )

def run_poller() -> None:
    settings = Settings.from_env()

    logger.info(
        "Starting ServiceNow poller: interval_seconds=%s",
        POLL_INTERVAL_SECONDS,
    )

    with IncidentLookup(settings) as lookup:

        while True:
            try:
                poll_once(lookup)

            except Exception:
                logger.exception(
                    "ServiceNow polling cycle failed"
                )

            time.sleep(POLL_INTERVAL_SECONDS)

