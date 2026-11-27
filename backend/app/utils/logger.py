import logging
from logging.handlers import RotatingFileHandler

from app import config

def setup_logging() -> None:
    config.LOGS_DIR.mkdir(parents=True, exist_ok=True)

    logger = logging.getLogger()
    logger.setLevel(logging.INFO)

    if logger.handlers:
        return

    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
    )

    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)

    file_handler = RotatingFileHandler(
        config.LOGS_DIR / "queue_management.log",
        maxBytes=5 * 1024 * 1024,
        backupCount=5,
        encoding="utf-8",
    )
    file_handler.setFormatter(formatter)

    logger.addHandler(console_handler)
    logger.addHandler(file_handler)

def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)

def log_call_attempt(
    logger: logging.Logger,
    ticket_id: int,
    level: int,
    attempt: int,
    person: dict,
) -> None:
    
    logger.info(
        "Calling resource: ticket_id=%s level=%s attempt=%s role=%s name=%s",
        ticket_id,
        level,
        attempt,
        person["role"],
        person["name"],
    )


def log_call_result(
    logger: logging.Logger,
    ticket_id: int,
    level: int,
    attempt: int,
    person: dict,
    status: str,
) -> None:
    
    logger.info(
        "Call completed: ticket_id=%s level=%s attempt=%s name=%s status=%s",
        ticket_id,
        level,
        attempt,
        person["name"],
        status,
    )