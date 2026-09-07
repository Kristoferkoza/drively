"""Who may file an editorial draft (L26-DZ-06).

Owner's ruling of 2026-08-01 (decisions E1 and E2): the agent that watches the
legal sources lives outside the product, drafts an entry and sends it in for a
human to verify. It has no account, and giving it one would put a publishing
account in an automation's hands.

So it authenticates with a shared key in a header. The key opens exactly one
door: filing a draft. It cannot publish, cannot read anybody's data and cannot
touch an entry that already exists.
"""

from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework.permissions import BasePermission

# A wire name the editorial agent is configured with, so it stays spelled out
# through a rename: changing it here alone closes the intake for a caller that
# still sends the old header.
EDITORIAL_INGEST_HEADER = "X-Drively-Editorial-Key"


class HasEditorialIngestKey(BasePermission):
    """Grants access to a caller presenting the configured ingest key.

    An unconfigured key closes the intake instead of opening it. A blank shared
    secret that matches a blank header would let the whole internet file drafts
    on any deployment that forgot to set the variable, which is the failure mode
    worth designing against, not the one worth documenting.
    """

    message = "Nieprawidłowy klucz redakcyjny."

    def has_permission(self, request, view) -> bool:
        expected = getattr(settings, "DRIVER_ZONE_EDITORIAL_INGEST_KEY", "")
        if not expected:
            return False

        presented = request.headers.get(EDITORIAL_INGEST_HEADER, "")
        if not presented:
            return False

        return constant_time_compare(presented, expected)
