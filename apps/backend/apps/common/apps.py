import logging

from django.apps import AppConfig

from apps.common.brand import EVENTS_LOGGER

logger = logging.getLogger(EVENTS_LOGGER)


class CommonConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.common"

    def ready(self):
        # QA-OPS-006: throttle counters silently fall back from Redis to a
        # per-process file cache when DJANGO_THROTTLE_REDIS_URL is unset
        # (settings.py), and nothing said which of the two a running process
        # was actually in. One line at startup, not a request-time signal:
        # the mode does not change while the process is alive.
        from django.conf import settings

        from .observability import log_event

        log_event(
            logger,
            "cache.startup",
            throttle_backend="redis" if settings.DJANGO_THROTTLE_REDIS_URL else "file",
        )
