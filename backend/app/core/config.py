"""Runtime settings, read from environment variables or backend/.env."""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'staybnb.db').as_posix()}"
    upload_dir: Path = BACKEND_DIR / "uploads"
    frontend_origin: str = "http://localhost:3000"
    cookie_secure: bool = False
    session_days: int = 30
    seed_on_boot: bool = True

    # Optional. Auth needs the first two; photo storage also needs the secret key.
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_secret_key: str = ""
    supabase_bucket: str = "photos"

    service_fee_pct: int = 14
    tax_pct: int = 12
    host_fee_pct: int = 3

    @property
    def supabase_auth_enabled(self) -> bool:
        return bool(self.supabase_url and self.supabase_publishable_key)

    @property
    def supabase_storage_enabled(self) -> bool:
        return bool(self.supabase_url and self.supabase_secret_key)


settings = Settings()
