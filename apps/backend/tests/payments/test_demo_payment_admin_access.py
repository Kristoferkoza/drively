"""The demo payments account can open the screens it exists for.

The seed advertises `payments-staff@drively.com` as "staff płatności", but it
only set `is_staff`. `IsPaymentAdmin` wants the flag **and**
`payments.manage_payment_admin`, which an administrator grants through the
"Finanse" group, so the account was redirected off the complaints queue and the
payment monitor: the one pair of screens it is there for.
"""

import pytest

from apps.common.demo_seed.users import grant_payment_admin_group
from apps.payments.permissions import PAYMENT_ADMIN_PERMISSION
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db


def _staff_user(email):
    user = create_user(email)
    user.is_staff = True
    user.save(update_fields=["is_staff"])
    return user


def test_the_group_carries_the_permission_the_screens_ask_for():
    user = _staff_user("seed-payments-admin@example.com")

    grant_payment_admin_group(user)

    # Permissions are cached per instance, so the check reads a fresh one.
    assert user.__class__.objects.get(pk=user.pk).has_perm(PAYMENT_ADMIN_PERMISSION)


def test_staff_without_the_group_still_cannot_read_the_complaint_queue():
    """The flag alone is not the role: that is the whole point of the group."""
    user = _staff_user("seed-payments-plain@example.com")

    response = authenticated_client(user).get("/api/v1/payments/admin/complaints/")

    assert response.status_code == 403


def test_the_seeded_group_opens_the_complaint_queue():
    user = _staff_user("seed-payments-granted@example.com")
    grant_payment_admin_group(user)

    response = authenticated_client(user).get("/api/v1/payments/admin/complaints/")

    assert response.status_code == 200
