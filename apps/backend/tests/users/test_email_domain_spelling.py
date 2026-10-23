import time

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from tests.helpers.throttling import throttle_rate
from tests.helpers.users import create_user
from tests.users.test_registration import REGISTRATION_PAYLOAD

pytestmark = pytest.mark.django_db

# A full-width "e": mail delivery folds it through IDNA into the ASCII domain.
FULL_WIDTH = "konto@" + chr(0xFF45) + "xample.com"


def test_the_stored_form_folds_the_domain_as_mail_delivery_does():
    normalize = get_user_model().objects.normalize_email
    too_long = "konto@" + "x" * 64 + ".com"

    assert normalize("Konto@" + chr(0xFF25) + "xample.COM") == "konto@example.com"
    assert normalize("konto@żółw.pl").startswith("konto@xn--")
    # A domain IDNA refuses still gets an answer: the sign-in passes on what was typed.
    assert normalize(too_long) == too_long
    # Folded, these labels outgrow the column, so the typed form is stored instead of failing.
    lengthened = "konto@" + "ą." * 120 + "pl"
    assert normalize(lengthened) == lengthened


def test_a_joiner_inside_the_domain_is_dropped_as_mail_delivery_drops_it():
    joined = "konto@exa" + chr(0x200D) + "mple.com"

    assert get_user_model().objects.normalize_email(joined) == "konto@example.com"


def test_an_oversized_domain_is_not_encoded():
    """Sign-in and the throttles pass raw input here, before any length check."""
    oversized = "konto@" + "".join(chr(0x4E00 + i) for i in range(5000)) + ".com"
    started = time.perf_counter()

    normalized = get_user_model().objects.normalize_email(oversized)

    assert normalized == oversized
    # Encoded, this label took seconds; refused by length it takes microseconds.
    assert time.perf_counter() - started < 1


@pytest.mark.parametrize(
    ("endpoint", "extra", "first"),
    [
        ("auth-register", {k: v for k, v in REGISTRATION_PAYLOAD.items() if k != "email"}, 201),
        ("auth-password-reset-request", {}, 200),
        ("auth-email-verification-request", {}, 200),
        ("token-obtain-pair", {"password": "ZleHaslo123!"}, 401),
    ],
    ids=["register", "password-reset", "verification-resend", "sign-in"],
)
@throttle_rate("register_email", "1/min")
@throttle_rate("password_reset_email", "1/min")
@throttle_rate("email_verify_email", "1/min")
@throttle_rate("login_email", "1/min")
def test_a_full_width_domain_shares_the_budget_of_the_ascii_one(settings, endpoint, extra, first):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(email="konto@example.com")
    client = APIClient()

    answers = [
        client.post(
            reverse(endpoint), {**extra, "email": email}, format="json", REMOTE_ADDR=address
        ).status_code
        for email, address in (("konto@example.com", "198.51.100.1"), (FULL_WIDTH, "198.51.100.2"))
    ]

    assert answers == [first, 429]


def test_a_full_width_domain_registers_no_second_account(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(email="konto@example.com")

    response = APIClient().post(
        reverse("auth-register"), {**REGISTRATION_PAYLOAD, "email": FULL_WIDTH}, format="json"
    )

    assert response.status_code == 201
    assert get_user_model().objects.filter(email__endswith="xample.com").count() == 1
    assert [message.to for message in mailoutbox] == [["konto@example.com"]]


def test_a_full_width_domain_signs_in_to_the_account():
    create_user(
        email="konto@example.com", password="StrongPass123!", email_verified_at=timezone.now()
    )

    response = APIClient().post(
        reverse("token-obtain-pair"),
        {"email": FULL_WIDTH, "password": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 200
