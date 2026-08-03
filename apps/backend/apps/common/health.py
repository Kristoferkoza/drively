"""L26-RUN-02: the one endpoint an orchestrator is allowed to ask about.

Deliberately a plain Django view rather than a DRF one. DRF brings default
permission classes, throttling and content negotiation, and every one of them is
a way for this endpoint to start answering something other than "is this process
able to serve". A load balancer that gets a 401 from a health check takes the
instance out of rotation for a reason that has nothing to do with its health.

Three things it must not do, all of them from the row:

- **no authentication**, because the caller is a proxy, not a person;
- **no PII**, because the response is readable by anything that can reach the
  port, which in most deployments is more than the public internet thinks;
- **no tenant role**. That one is free here: `RowLevelSecurityMiddleware` enters
  the restricted role only for `/api/`, and this path is deliberately outside it.
  The test pins that, because "free because of where the path lives" is exactly
  the kind of property a later refactor breaks without noticing.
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

    The build identifier is whatever was baked into the image. Empty means
    nobody baked one in, and the response says so rather than inventing a value:
    a health check that always reports a version is a health check that cannot
    tell two deployments apart.
    """

    database_ok = _database_is_reachable()
    payload = {
        "status": "ok" if database_ok else "degraded",
        "build": str(getattr(settings, "DRIVELY_BUILD_ID", "") or ""),
        "database": "ok" if database_ok else "unreachable",
    }
    return JsonResponse(payload, status=200 if database_ok else 503)
