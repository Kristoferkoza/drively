"""Who may file an editorial draft, and who may moderate one.

The agent watching the legal sources lives outside the product and has no account, giving it one being a publishing account in an automation's hands, so it authenticates with a shared key that opens exactly one door.
"""

from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework.permissions import BasePermission

from apps.common.permissions import HasStaffPermission

DRIVER_ZONE_MODERATION_PERMISSION = "driver_zone.manage_driver_zone_moderation"


class IsDriverZoneModerator(HasStaffPermission):
    """Staff who may moderate Driver Zone entries, whose legal updates go out to subscribers."""

    required_permission = DRIVER_ZONE_MODERATION_PERMISSION


# A wire name the editorial agent is configured with, so it stays spelled out
# through a rename: changing it here alone closes the intake for a caller that
# still sends the old header.
EDITORIAL_INGEST_HEADER = "X-Drively-Editorial-Key"


class HasEditorialIngestKey(BasePermission):
    """Grants access to a caller presenting the configured ingest key.

    An unconfigured key closes the intake, a blank secret matching a blank header being an open door on every deployment that forgot the variable.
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
