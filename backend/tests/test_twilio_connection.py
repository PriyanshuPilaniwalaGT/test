from app.services.twilio_service import TwilioCaller


caller = TwilioCaller()

result = caller.place_call(
    phone="+918585050721",
    message="Queue management test call",
)

print(result)