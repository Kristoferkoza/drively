"""The one endpoint an orchestrator is allowed to ask about.

A plain Django view rather than a DRF one, whose permissions, throttling and content negotiation are each a way to start answering something other than "can this process serve"; no authentication, because the caller is a proxy, no personal data, because anything reaching the port can read it, and no tenant role, the restricted one being entered for `/api/` alone.
"""

from django.conf import settings
from django.db import DatabaseError, connection
from django.http import JsonResponse
from django.views.decorators.cache import never_cache


def _database_is_reachable() -> bool:
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            return cursor.fetchone() == (1,)
    except DatabaseError:
        return False


@never_cache
def healthz(_request):
    """200 when this process can serve and reach its database, 503 otherwise.

    The build identifier is whatever was baked into the image, and empty says so rather than inventing a value that cannot tell two deployments apart.
    """

    database_ok = _database_is_reachable()
    payload = {
        "status": "ok" if database_ok else "degraded",
        "build": str(getattr(settings, "DRIVELY_BUILD_ID", "") or ""),
        "database": "ok" if database_ok else "unreachable",
    }
    return JsonResponse(payload, status=200 if database_ok else 503)
