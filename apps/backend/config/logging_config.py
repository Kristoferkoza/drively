from apps.common.brand import EVENTS_LOGGER, REQUEST_LOGGER


# Every record carries the correlation id of its request, so a log is
# searchable by one user's click rather than by timestamp. Plain text to stdout,
# because that is a container's log and no collector has been chosen; the format
# is machine-splittable, so one can arrive without this file changing.
def build_logging(level):
    return {
        "version": 1,
        "disable_existing_loggers": False,
        "filters": {
            "correlation_id": {
                "()": "apps.common.observability.CorrelationIdFilter",
            },
            "request_path": {
                "()": "apps.common.observability.RequestPathFilter",
            },
        },
        "formatters": {
            # One line of JSON per record (L26-OBS-02). A log a machine can read is
            # the difference between grepping a support report and finding it.
            "structured": {
                "()": "apps.common.observability.JsonFormatter",
            },
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "filters": ["correlation_id"],
                "formatter": "structured",
            },
        },
        "root": {
            "handlers": ["console"],
            "level": level,
        },
        "loggers": {
            # Django's request logger already reports 4xx and 5xx; it needed a format,
            # an id and the route in place of the typed path, which can carry a PESEL.
            # Left at WARNING so a 404 does not drown the events that matter.
            "django.request": {
                "handlers": ["console"],
                "filters": ["request_path"],
                "level": "WARNING",
                "propagate": False,
            },
            # One line per request: method, matched route, status, duration and the
            # correlation id. The route is the URL pattern, never the path, so the
            # line cannot carry what the caller typed.
            REQUEST_LOGGER: {
                "handlers": ["console"],
                "level": "INFO",
                "propagate": False,
            },
            # The domain events this row is about: checkout and provider webhooks.
            EVENTS_LOGGER: {
                "handlers": ["console"],
                "level": "INFO",
                "propagate": False,
            },
        },
    }
