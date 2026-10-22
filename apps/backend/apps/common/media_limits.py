"""The `mediaLimit` payload: whether an image may be changed now and, if not, from when."""

import math
import time
from datetime import UTC, datetime

from rest_framework.exceptions import APIException

from .throttling import get_scope_wait


def build_available_media_limit():
    return {
        "available": True,
        "retryAfterSeconds": None,
        "availableAt": None,
    }


def build_locked_media_limit(wait):
    retry_after_seconds = max(1, math.ceil(wait)) if wait is not None else None
    available_at = None
    if retry_after_seconds is not None:
        available_at = datetime.fromtimestamp(
            time.time() + retry_after_seconds,
            tz=UTC,
        ).isoformat()
    return {
        "available": False,
        "retryAfterSeconds": retry_after_seconds,
        "availableAt": available_at,
    }


def get_media_limit(scope, ident):
    wait = get_scope_wait(scope, ident)
    return build_available_media_limit() if wait is None else build_locked_media_limit(wait)


class MediaUploadThrottled(APIException):
    """429 response with a user-friendly detail and machine-readable retry time."""

    status_code = 429
    default_code = "throttled"

    def __init__(self, detail, wait=None):
        self.wait = max(1, math.ceil(wait)) if wait is not None else None
        self.detail = {
            "detail": detail,
            "mediaLimit": build_locked_media_limit(self.wait),
        }
