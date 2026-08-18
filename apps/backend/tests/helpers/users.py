from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION


def create_user(email="driver@example.com", password="StrongPass123!", **extra_fields):
    """Create a user who could actually use the product.

    The consent versions are part of that, the same way ``email_verified_at`` is
    in the schools helper: an account that registered through the form holds
    both, and the gate in DEFAULT_PERMISSION_CLASSES refuses everything to an
    account that does not (L26-OPER-08). A fixture without them would not be a
    stricter test, it would be a test of the gate five hundred times over.

    ``extra_fields`` still wins, so a test about the gate itself can hand back
    an account owing an acceptance.
    """
    defaults = {
        "terms_accepted_at": timezone.now(),
        "terms_accepted_version": CURRENT_TERMS_VERSION,
        "privacy_accepted_at": timezone.now(),
        "privacy_accepted_version": CURRENT_PRIVACY_VERSION,
    }
    return get_user_model().objects.create_user(
        email=email,
        password=password,
        **{**defaults, **extra_fields},
    )
