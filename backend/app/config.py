from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "data" / "db" /"queue_management.db"

HIERARCHY_DIR = BASE_DIR / "data" / "resources" / "hierarchy"

ROSTER_DIR = BASE_DIR / "data" / "resources" / "roster"

LOGS_DIR = BASE_DIR / "logs"