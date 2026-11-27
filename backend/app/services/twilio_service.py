import os

from dotenv import load_dotenv
from twilio.rest import Client

from app import config
from app.services.caller import CallResult
from app.utils.logger import get_logger

load_dotenv(config.BASE_DIR / ".env")

logger = get_logger(__name__)


class TwilioCaller:
    def __init__(self):
        account_sid = os.getenv("TWILIO_ACCOUNT_SID")
        auth_token = os.getenv("TWILIO_AUTH_TOKEN")
        phone_number = os.getenv("TWILIO_PHONE_NUMBER")

        if not account_sid or not auth_token or not phone_number:
            raise RuntimeError("Twilio configuration is missing")

        self.client = Client(account_sid, auth_token)
        self.phone_number = phone_number


    def place_call(
        self,
        phone: str,
        message: str,
    ) -> CallResult:

        call = self.client.calls.create(
            to=phone,
            from_=self.phone_number,
            twiml=f"<Response><Say>{message}</Say></Response>",
        )

        logger.info(
            "Twilio call created: call_sid=%s",
            call.sid,
        )

        return CallResult(
            call_id=call.sid,
            status="INITIATED",
        )