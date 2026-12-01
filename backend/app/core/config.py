import os


class Settings:
    @property
    def database_url(self) -> str:
        raw = os.getenv("DATABASE_URL", "").strip()
        if not raw:
            if os.getenv("VERCEL"):
                return "sqlite:////tmp/estrellaguia.db"
            return "sqlite:///./estrellaguia.db"
        if raw.startswith("postgres://"):
            return "postgresql+psycopg://" + raw[len("postgres://"):]
        if raw.startswith("postgresql://") and not raw.startswith("postgresql+psycopg://"):
            return "postgresql+psycopg://" + raw[len("postgresql://"):]
        return raw

    @property
    def jwt_secret(self) -> str:
        return os.getenv("JWT_SECRET", "estrellaguia-dev-secret-change-in-prod-2026")

    @property
    def jwt_algorithm(self) -> str:
        return "HS256"

    @property
    def jwt_expire_minutes(self) -> int:
        return int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

    @property
    def admin_init_email(self) -> str:
        return os.getenv("ADMIN_INIT_EMAIL", "admin@estrellaguia.mx")

    @property
    def admin_init_password(self) -> str:
        return os.getenv("ADMIN_INIT_PASSWORD", "EstrellaGuia2026!")

    @property
    def admin_init_name(self) -> str:
        return os.getenv("ADMIN_INIT_NAME", "Dirección RH Estrella Guía")

    @property
    def gemini_api_key(self) -> str:
        return os.getenv("GEMINI_API_KEY", "").strip()

    @property
    def ai_enabled(self) -> bool:
        return bool(self.gemini_api_key)


settings = Settings()
