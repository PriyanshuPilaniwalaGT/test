from app.services.caller import CallResult
from app.services.escalation_service import execute_escalation
from uuid import uuid4
from app.utils.logger import setup_logging

setup_logging()

class TestCaller:
    def __init__(self):
        self.call_number = 0

    def place_call(self, phone: str, message: str) -> CallResult:
        self.call_number += 1

        if self.call_number == 1:
            status = "REJECTED"
        else:
            status = "NO_ANSWER"

        print(
            f"Call {self.call_number}: "
            f"{phone} -> {status}"
        )

        return CallResult(
            status=status,
            call_id=f"TEST_{uuid4().hex}",
        )


caller = TestCaller()

result = execute_escalation(
    ticket_id=1,  # replace with the ID returned by process_ticket()
    assignment_group="test_hierarchy",
    message="Test P1 escalation",
    caller=caller,
)

print("\nFinal result:")
print(result)
