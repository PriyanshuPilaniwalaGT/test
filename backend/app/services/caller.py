from dataclasses import dataclass
from typing import Protocol


INITIATED = "INITIATED"
ACKNOWLEDGED = "ACKNOWLEDGED"
REJECTED = "REJECTED"
NO_ANSWER = "NO_ANSWER"
BUSY = "BUSY"

FINAL_STATUSES = {INITIATED, ACKNOWLEDGED, REJECTED, NO_ANSWER, BUSY}

@dataclass(frozen=True)
class CallResult:
    call_id: str
    status: str = INITIATED

class Caller(Protocol):
    def place_call(self, phone: str, message    : str) -> CallResult:
        ...