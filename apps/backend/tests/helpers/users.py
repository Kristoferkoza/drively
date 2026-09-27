from datetime import date

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION


def create_user(email="driver@example.com", password="StrongPass123!", **extra_fields):
    """Create a user who could actually use the product, consents included, or the default
    permission gate refuses everything. ``extra_fields`` wins, so a test about the gate can
    hand back an account owing an acceptance.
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
    """A user with a full name, phone and birth date, as the account screens read it: somebody
    whose personal data is there to remove or to hand over.
    """
    return create_user(
        email=email,
        password=password,
        first_name="Anna",
        last_name="Kowalska",
        phone="+48 500 100 200",
        birth_date=date(1998, 4, 12),
    )
