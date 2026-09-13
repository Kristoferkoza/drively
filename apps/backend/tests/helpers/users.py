from datetime import date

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


def create_person(email: str, password: str = "StrongPass123!"):
    """A user with a full name, phone and birth date, as the account screens read it.

    Anonymisation and data export both need somebody whose personal data is
    actually there to remove or to hand over, so both used to build the same
    person side by side.
    """
    return create_user(
        email=email,
        password=password,
        first_name="Anna",
        last_name="Kowalska",
        phone="+48 500 100 200",
        birth_date=date(1998, 4, 12),
    )
