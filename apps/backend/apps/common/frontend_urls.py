"""An absolute address on the web app, from a path stored without its host."""

from urllib.parse import urlencode

from django.conf import settings


def build_frontend_url(path: str, params: dict[str, str] | None = None) -> str:
    url = f"{settings.FRONTEND_APP_URL.rstrip('/')}/{path.lstrip('/')}"
    if params:
        url = f"{url}?{urlencode(params)}"
    return url
