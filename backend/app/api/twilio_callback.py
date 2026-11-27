from fastapi import APIRouter, Form, HTTPException
from fastapi.responses import Response

from app.db.call_log_repository import update_call_status
from app.db.database import db_session
from app.utils.logger import get_logger


router = APIRouter(prefix="/api/twilio", tags=["twilio"])

logger = get_logger(__name__)


STATUS_MAP = {
    "no-answer": "NO_ANSWER",
    "busy": "BUSY",
}


@router.post("/status")
def call_status(
    CallSid: str = Form(...),
    CallStatus: str = Form(...),
):
    status = STATUS_MAP.get(CallStatus)

    if status is None:
        logger.info(
            "Twilio status ignored: call_sid=%s status=%s",
            CallSid,
            CallStatus,
        )

        return {"received": True}

    with db_session() as conn:
        update_call_status(
            conn=conn,
            twilio_call_id=CallSid,
            status=status,
        )

    logger.info(
        "Twilio call status updated: call_sid=%s status=%s",
        CallSid,
        status,
    )

    return {"received": True}


@router.post("/gather")
def gather_result(
    CallSid: str = Form(...),
    Digits: str = Form(...),
):
    digit_status = {
        "1": "ACKNOWLEDGED",
        "2": "REJECTED",
    }

    status = digit_status.get(Digits)

    if status is None:
        raise HTTPException(
            status_code=400,
            detail="Expected digit 1 or 2",
        )

    with db_session() as conn:
        update_call_status(
            conn=conn,
            twilio_call_id=CallSid,
            status=status,
        )

    logger.info(
        "Twilio keypad result stored: call_sid=%s status=%s",
        CallSid,
        status,
    )

    spoken_message = (
        "The incident has been acknowledged. Thank you."
        if status == "ACKNOWLEDGED"
        else "The incident has been rejected. Thank you."
    )

    twiml = (
        "<Response>"
        f"<Say>{spoken_message}</Say>"
        "<Hangup/>"
        "</Response>"
    )

    return Response(
        content=twiml,
        media_type="application/xml",
    )