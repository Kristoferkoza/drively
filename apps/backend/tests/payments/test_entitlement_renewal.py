from datetime import timedelta

import pytest
from django.utils import timezone

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentSubscription
from tests.helpers.api import authenticated_client

from .helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _theory_expiry(user):
    """The furthest expiry the learner holds, which is what access ends on."""
    return (
        PaymentEntitlement.objects.filter(user=user, code=THEORY_ACCESS_ENTITLEMENT)
        .order_by("-expires_at")
        .values_list("expires_at", flat=True)
        .first()
    )


def _buy_theory_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    return response


def test_renewing_early_adds_to_the_running_period(user):
    """Buying again while access runs extends it instead of restarting it.

    The regression this guards: the new expiry used to be counted from the
    moment of payment, so a learner renewing with time left paid twice for the
    overlap. Nothing revoked the old row, so access never dropped and no test
    failed, which is exactly why this one asserts the date rather than the fact
    of having access.
    """
    _buy_theory_access(user)
    first_expiry = _theory_expiry(user)
    assert first_expiry is not None

    _buy_theory_access(user)
    second_expiry = _theory_expiry(user)

    period = first_expiry - timezone.now()
    # The second period starts where the first ended, so the gap between the two
    # expiries is one whole period, give or take the seconds the requests took.
    assert second_expiry - first_expiry >= period - timedelta(minutes=1)


def test_renewing_early_extends_the_subscription_period_too(user):
    """QA-CODE-001: the subscription row must agree with the entitlement it
    grants, or the period-end sweep expires an entitlement whose own
    expires_at is still in the future.

    Each renewal creates its own PaymentSubscription row (one per checkout
    session), so this used to always start the new row's period at "now",
    ending it before the entitlement it granted. This asserts the date, not
    just presence, for the same reason the entitlement test above does.
    """
    _buy_theory_access(user)
    first_entitlement_expiry = _theory_expiry(user)

    _buy_theory_access(user)
    second_entitlement_expiry = _theory_expiry(user)
    second_subscription_period_end = (
        PaymentSubscription.objects.filter(user=user)
        .order_by("-current_period_end")
        .values_list("current_period_end", flat=True)
        .first()
    )

    assert second_subscription_period_end == second_entitlement_expiry
    assert second_subscription_period_end > first_entitlement_expiry


def test_buying_after_a_lapse_starts_today(user):
    """An expired period is not a period to extend."""
    _buy_theory_access(user)
    PaymentEntitlement.objects.filter(user=user).update(
        expires_at=timezone.now() - timedelta(days=10),
    )

    _buy_theory_access(user)

    assert _theory_expiry(user) > timezone.now()
    # Counted from today, not from ten days ago: an expiry in the past would
    # mean the learner paid for a period they had already used up.
    assert _theory_expiry(user) - timezone.now() > timedelta(days=1)
