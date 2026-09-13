"""The single place that turns a media filename into the URL clients fetch.

Two callers used to build the string themselves and each got it wrong: one returned empty whenever ``THEORY_MEDIA_BASE_URL`` was unset, the other doubled the leading slash that ``MEDIA_URL`` already carries, which a browser reads as a host named ``media``. Relative on purpose, the web proxying ``/media/:path*`` to stay same-origin.
"""

from urllib.parse import quote

from django.conf import settings

DEFAULT_STORAGE_PREFIX = "theory/questions"


def build_question_media_url(filename: str, base_url: str = "") -> str:
    """Return the client-facing URL for a question media file.

    ``base_url`` wins when given, a CDN in front of the files, and otherwise it is MEDIA_URL and the storage prefix.
    """
    if not filename:
        return ""

    base = (base_url or getattr(settings, "THEORY_MEDIA_BASE_URL", "")).rstrip("/")
    if base:
        return f"{base}/{quote(filename, safe='')}"

    prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", DEFAULT_STORAGE_PREFIX).strip("/")
    # strip, not rstrip: MEDIA_URL is "/media/" at runtime, and rstrip alone
    # leaves the leading slash that the f-string below then doubles.
    media_url = str(settings.MEDIA_URL).strip("/")
    return f"/{media_url}/{prefix}/{quote(filename, safe='')}"
