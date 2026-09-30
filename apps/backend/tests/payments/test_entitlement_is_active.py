"""A learner's access reads as active by the same rule theory enforces it by."""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.payments.choices import PaymentEntitlementGrantSource
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements.queries import user_has_active_entitlement
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user
from tests.helpers.theory import grant_theory_access

pytestmark = pytest.mark.django_db


def _school_grant(email, expires_at):
    user = create_user(email)
    entitlement = grant_theory_access(user)
    entitlement.grant_source = PaymentEntitlementGrantSource.SCHOOL
    entitlement.starts_at = timezone.now() - timedelta(days=60)
    entitlement.expires_at = expires_at
    entitlement.save(update_fields=["grant_source", "starts_at", "expires_at"])
    return user


def _listed(user):
    [row] = authenticated_client(user).get("/api/v1/payments/entitlements/").data
    return row


def test_a_school_grant_past_its_end_reads_as_inactive():
    # Nothing moves a school grant to EXPIRED, so its status stays ACTIVE.
    user = _school_grant("po-terminie@example.com", timezone.now() - timedelta(days=1))

    row = _listed(user)

    assert row["status"] == "ACTIVE"
    assert row["isActive"] is False
    assert user_has_active_entitlement(user, THEORY_ACCESS_ENTITLEMENT) is False


def test_a_school_grant_before_its_end_reads_as_active():
    user = _school_grant("przed-terminem@example.com", timezone.now() + timedelta(days=30))

    assert _listed(user)["isActive"] is True
    assert user_has_active_entitlement(user, THEORY_ACCESS_ENTITLEMENT) is True


def test_a_grant_without_an_end_reads_as_active():
    user = create_user("bezterminowy@example.com")
    grant_theory_access(user)

    assert _listed(user)["isActive"] is True
