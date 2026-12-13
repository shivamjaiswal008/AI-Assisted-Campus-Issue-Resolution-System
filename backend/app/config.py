"""Settings, read from backend/.env (see .env.example)."""
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.engine import URL

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# DATABASE_URL (if set) wins; otherwise the URL is built from the DB_* values,
# so special characters in the password need no escaping.
DATABASE_URL = os.getenv("DATABASE_URL") or URL.create(
    "postgresql+psycopg",
    username=os.getenv("DB_USER", "postgres"),
    password=os.getenv("DB_PASSWORD", "postgres"),
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", "5432")),
    database=os.getenv("DB_NAME", "campus_issues"),
).render_as_string(hide_password=False)

# Without your own SECRET_KEY a random one is used (everyone is logged out on restart).
_key = os.getenv("SECRET_KEY", "")
SECRET_KEY = secrets.token_hex(32) if len(_key) < 32 or _key.startswith("change-this") else _key
TOKEN_HOURS = 12

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-latest").strip()

# Hours allowed to resolve a complaint, by priority (SLA).
SLA_HOURS = {"Urgent": 4, "High": 24, "Medium": 72, "Low": 120}
