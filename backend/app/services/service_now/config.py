from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import dotenv_values
from app import config
from .errors import ServiceNowError

ROOT_ENV_FILE = config.BASE_DIR / ".env"

@dataclass(frozen=True)
class Settings:
    base_url: str
    client_id: str
    client_secret: str
    token_path: str
    assignment_group: str

    @classmethod
    def from_env(cls) -> Settings:
        file_values = dotenv_values(ROOT_ENV_FILE)

        def value(name: str, default: str = "") -> str:
            return os.environ[name] if name in os.environ else str(file_values.get(name) or default)

        base_url = value("SERVICENOW_BASE_URL").strip().rstrip("/")
        client_id = value("SERVICENOW_CLIENT_ID").strip()
        client_secret = value("SERVICENOW_CLIENT_SECRET").strip()
        assignment_group = value("SERVICENOW_ASSIGNMENT_GROUP").strip()
        if not base_url or not client_id or not client_secret:
            raise ServiceNowError(
                "Set SERVICENOW_BASE_URL, SERVICENOW_CLIENT_ID, and "
                "SERVICENOW_CLIENT_SECRET in incident_lookup/.env or the project .env."
            )
        return cls(
            base_url=base_url,
            client_id=client_id,
            client_secret=client_secret,
            token_path=value("SERVICENOW_TOKEN_PATH", "/oauth_token.do").strip(),
            assignment_group=assignment_group,
        )
