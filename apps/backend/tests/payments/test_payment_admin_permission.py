import pytest
from django.contrib.auth import get_user_model

from tests.helpers.api import authenticated_client
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db

# A representative payment-admin endpoint: what gates it gates the whole surface.
ENDPOINT = "/api/v1/payments/admin/products/"


def test_staff_without_the_finance_permission_is_blocked():
    # is_staff alone is no longer enough: this is exactly the blanket gate the
    # finance sub-role replaces.
    user = get_user_model().objects.create_user(
        email="plain-staff@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    assert authenticated_client(user).get(ENDPOINT).status_code == 403


def test_staff_with_the_finance_permission_is_allowed():
    user = create_payment_admin_user(email="finance-staff@example.com")

    assert authenticated_client(user).get(ENDPOINT).status_code == 200


def test_a_superuser_is_allowed_without_an_explicit_grant():
    user = get_user_model().objects.create_user(
        email="root@example.com",
        password="StrongPass123!",
        is_staff=True,
        is_superuser=True,
    )

    assert authenticated_client(user).get(ENDPOINT).status_code == 200


def test_a_non_staff_user_is_blocked():
    user = get_user_model().objects.create_user(
        email="member@example.com",
        password="StrongPass123!",
    )

    assert authenticated_client(user).get(ENDPOINT).status_code == 403
