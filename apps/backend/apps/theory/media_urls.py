"""The single place that turns a media filename into the URL clients fetch.

Two callers used to build this string themselves and each got it wrong in its
own way, which is why a question could carry a picture nobody ever saw.

The importer returned an empty string whenever ``THEORY_MEDIA_BASE_URL`` was
unset, and unset is the default, so every imported question lost its media_url
while keeping media_type and media_title. The video conversion did have a
fallback, but wrote ``//media/...``: ``settings.MEDIA_URL`` already carries a
leading slash (Django prepends the script prefix even though settings.py spells
it ``"media/"``) and the f-string added a second one. A browser reads a leading
``//`` as protocol-relative and goes looking for a host named ``media``.

The web app proxies ``/media/:path*`` to the backend so the path stays
same-origin, which is why the URL is deliberately relative rather than absolute.
Mobile resolves it against its own API base.
"""

from urllib.parse import quote

from django.conf import settings

DEFAULT_STORAGE_PREFIX = "theory/questions"


def build_question_media_url(filename: str, base_url: str = "") -> str:
    """Return the client-facing URL for a question media file.

    ``base_url`` wins when given (a CDN in front of the files); otherwise the
    URL is built from MEDIA_URL and the storage prefix, which is what a local
    or single-host deployment serves.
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
