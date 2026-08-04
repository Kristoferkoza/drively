from django.apps import AppConfig


class SchoolsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.schools"

    def ready(self):
        from . import (
            analytics_cache_signals,  # noqa: F401  (retires the analytics cache)
            signals,  # noqa: F401  (registers m2m_changed receivers)
        )
