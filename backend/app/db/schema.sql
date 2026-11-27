CREATE TABLE IF NOT EXISTS ticket_details(
    id  INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_sys_id   TEXT NOT NULL UNIQUE,
    ticket_id   TEXT NOT NULL,
    short_description   TEXT NOT NULL,
    assignment_group    TEXT NOT NULL,
    ticket_type TEXT NOT NULL ,
    ticket_state    TEXT NOT NULL,
    ticket_created_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS call_logs(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES ticket_details(id) ON DELETE CASCADE,
    twilio_call_id  TEXT NOT NULL,
    call_to_name    TEXT NOT NULL,
    call_to_phone   TEXT NOT NULL,
    call_ack_status TEXT NOT NULL DEFAULT 'INITIATED'
        CHECK (call_ack_status IN ('INITIATED', 'ACKNOWLEDGED', 'REJECTED', 'NO_ANSWER', 'BUSY')),
    resource_level  INTEGER NOT NULL CHECK (resource_level BETWEEN 1 AND 4),
    call_date   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_call_logs_twilio_call_id ON call_logs (twilio_call_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_ticket_id ON call_logs (ticket_id);