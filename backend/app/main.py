from fastapi import FastAPI
from app.utils.logger import setup_logging
from app.api.twilio_callback import router as twilio_router
from app.utils.logger import setup_logging


setup_logging()

app = FastAPI()

app.include_router(twilio_router)

