import logging

from django.apps import AppConfig

from apps.common.brand import EVENTS_LOGGER

logger = logging.getLogger(EVENTS_LOGGER)


class CommonConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.common"

    def ready(self):
        # The throttle counters fall back from Redis to a per-process file cache
        # when the URL is unset, and nothing said which a process was in. One
        # line at startup, the mode not changing while the process lives.
        from django.conf import settings

        from .drf_messages import use_polish_messages
        from .observability import log_event

        use_polish_messages()

        log_event(
            logger,
            "cache.startup",
            throttle_backend="redis" if settings.DJANGO_THROTTLE_REDIS_URL else "file",
        )
