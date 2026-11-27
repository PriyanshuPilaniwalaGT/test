import sqlite3
from pathlib import Path
from contextlib import contextmanager

from app import config

SCHEMA_FILE = Path(__file__).with_name("schema.sql")

def get_connection() -> sqlite3.Connection:
    config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(config.DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db() -> None:
    conn = get_connection()
    try:
        conn.executescript(SCHEMA_FILE.read_text(encoding="utf-8"))
    finally:
        conn.close()

@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

if __name__ == "__main__":
    init_db()
    print(f"Database initialized at {config.DB_PATH}")