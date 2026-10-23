"""A payout bound to the sales it settles, and a settlement whose amounts add up to the gross sales."""

import uuid
from datetime import datetime, time, timedelta

import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPayoutStatus,
    PaymentProviderEventType,
    PaymentRefundType,
)
from apps.payments.models import PaymentCheckoutSession, PaymentPayout, PaymentProviderEvent
from apps.payments.refunds import create_refund_for_session
from apps.payments.seller_accounts import ensure_school_seller_account
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school
from tests.payments.helpers import create_payment_admin_user, settle_refund
from tests.schools.test_course_payment_refunds import create_finance_fixture

pytestmark = pytest.mark.django_db

PAYOUTS_URL = "/api/v1/payments/admin/payouts/"
TEN_DAYS_AGO = timezone.localdate() - timedelta(days=10)


def _admin_client():
    return authenticated_client(create_payment_admin_user("payout-links@example.com"))


def _uuids(payout_data):
    return {str(value) for value in payout_data["checkoutSessionUuids"]}


def _payout_body(seller_account, **overrides):
    return {
        "sellerAccountUuid": str(seller_account.uuid),
        "status": PaymentPayoutStatus.PENDING,
        "periodStart": str(TEN_DAYS_AGO - timedelta(days=5)),
        "periodEnd": str(TEN_DAYS_AGO + timedelta(days=5)),
        "payoutAmount": 1000,
        **overrides,
    }


def _sale(session, *, completed=TEN_DAYS_AGO, payout=None):
    session.completed_at = timezone.make_aware(datetime.combine(completed, time(12)))
    session.payout = payout
    session.save(update_fields=("completed_at", "payout"))
    return session


def _copy_sale(session, reference, **changes):
    copy = PaymentCheckoutSession.objects.get(pk=session.pk)
    copy.pk = None
    copy.uuid = uuid.uuid4()
    copy.provider_reference = reference
    copy.idempotency_key = reference
    for field, value in changes.items():
        setattr(copy, field, value)
    copy.save()
    return copy


@override_settings(FEATURE_MARKETPLACE=True)
def test_settlement_adds_up_to_gross_sales_with_a_refund_after_the_payout():
    manager, school, (_enrollment, _payment, refunded), (_kept_enrollment, _kept, kept) = (
        create_finance_fixture()
    )
    _sale(refunded)
    _sale(kept)
    created = _admin_client().post(
        PAYOUTS_URL,
        _payout_body(
            refunded.seller_account,
            status=PaymentPayoutStatus.PAID,
            # The operator's report: 44 short of the net of the two sales (3114 + 2530).
            payoutAmount=5600,
        ),
        format="json",
    )
    assert created.status_code == 201, created.data
    # A late cancellation keeps the commission, so the school gives back more than it was paid.
    settle_refund(
        create_refund_for_session(
            session=refunded, refund_type=PaymentRefundType.LATE_CANCELLATION, reason="Odwołanie"
        )
    )

    settlement = (
        authenticated_client(manager)
        .get(f"/api/v1/schools/memberships/{school.uuid}/finances/")
        .data["settlement"]
    )

    assert settlement["providerNetAmount"] == 5644 - 3162
    assert settlement["providerPaidAmount"] == 5600
    assert settlement["operatorDifferenceAmount"] == 44
    assert settlement["refundedAfterPayoutAmount"] == 3162
    assert settlement["providerPendingAmount"] == 0
    assert settlement["owedToPlatformAmount"] == 3162
    assert settlement["grossAmount"] == (
        settlement["platformFeeAmount"]
        + settlement["providerFeeAmount"]
        + settlement["providerPaidAmount"]
        + settlement["providerScheduledAmount"]
        + settlement["operatorDifferenceAmount"]
        + settlement["providerPendingAmount"]
        - settlement["owedToPlatformAmount"]
    )


@override_settings(FEATURE_MARKETPLACE=True)
def test_a_refund_inside_the_payout_period_is_netted_by_the_payout():
    manager, school, (_enrollment, _payment, refunded), (_kept_enrollment, _kept, kept) = (
        create_finance_fixture()
    )
    _sale(refunded)
    _sale(kept, completed=timezone.localdate())
    created = _admin_client().post(
        PAYOUTS_URL,
        _payout_body(
            refunded.seller_account,
            periodEnd=str(timezone.localdate() - timedelta(days=1)),
            checkoutSessionUuids=[str(refunded.uuid)],
            payoutAmount=1000,
        ),
        format="json",
    )
    assert created.status_code == 201, created.data
    refund = create_refund_for_session(
        session=refunded, refund_type=PaymentRefundType.WITHDRAWAL, amount=2000, reason="Korekta"
    )
    settle_refund(refund)
    refund.refresh_from_db()
    refund.processed_at = timezone.now() - timedelta(days=9)
    refund.save(update_fields=("processed_at",))

    settlement = (
        authenticated_client(manager)
        .get(f"/api/v1/schools/memberships/{school.uuid}/finances/")
        .data["settlement"]
    )

    refunded_net = refund.seller_amount - refund.provider_fee_amount
    assert settlement["providerScheduledAmount"] == 1000
    assert settlement["operatorDifferenceAmount"] == 3114 - refunded_net - 1000
    assert settlement["refundedAfterPayoutAmount"] == 0
    assert settlement["providerPendingAmount"] == 2530
    assert settlement["owedToPlatformAmount"] == 0


def test_a_new_payout_takes_the_free_sales_of_its_period():
    _manager, _school, (_enrollment, _payment, free), (_kept_enrollment, _kept, kept) = (
        create_finance_fixture()
    )
    seller_account = free.seller_account
    failed = PaymentPayout.objects.create(
        seller_account=seller_account,
        status=PaymentPayoutStatus.FAILED,
        period_start=TEN_DAYS_AGO,
        period_end=TEN_DAYS_AGO,
    )
    pending = PaymentPayout.objects.create(
        seller_account=seller_account,
        status=PaymentPayoutStatus.PENDING,
        period_start=TEN_DAYS_AGO,
        period_end=TEN_DAYS_AGO,
    )
    _sale(free)
    _sale(kept, payout=failed)
    _copy_sale(free, "DEMO-PAYOUT-TAKEN", payout=pending)
    _copy_sale(free, "DEMO-PAYOUT-LATER", completed_at=timezone.now())
    _copy_sale(free, "DEMO-PAYOUT-UNPAID", status=CheckoutSessionStatus.PENDING)

    response = _admin_client().post(PAYOUTS_URL, _payout_body(seller_account), format="json")

    assert response.status_code == 201, response.data
    assert _uuids(response.data) == {str(free.uuid), str(kept.uuid)}
    event = PaymentProviderEvent.objects.get(
        event_type=PaymentProviderEventType.PAYOUT_CHANGED,
        payload__subjectUuid=response.data["uuid"],
    )
    assert event.payload["changes"]["checkoutSessionUuids"] == {
        "before": [],
        "after": sorted([str(free.uuid), str(kept.uuid)]),
    }


@pytest.mark.parametrize("sale", ["other_seller", "live_payout", "unpaid"])
def test_a_payout_refuses_a_sale_it_cannot_settle(sale):
    _manager, _school, (_enrollment, _payment, session), _kept = create_finance_fixture()
    seller_account = session.seller_account
    if sale == "other_seller":
        changes = {"seller_account": ensure_school_seller_account(create_school("OSK Obca"))}
    elif sale == "live_payout":
        changes = {
            "payout": PaymentPayout.objects.create(
                seller_account=seller_account,
                status=PaymentPayoutStatus.PAID,
                period_start=TEN_DAYS_AGO,
                period_end=TEN_DAYS_AGO,
            )
        }
    else:
        changes = {"status": CheckoutSessionStatus.FAILED}
    refused = _copy_sale(session, "DEMO-PAYOUT-REFUSED", **changes)
    payouts_before = PaymentPayout.objects.count()

    response = _admin_client().post(
        PAYOUTS_URL,
        _payout_body(seller_account, checkoutSessionUuids=[str(session.uuid), str(refused.uuid)]),
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"checkoutSessionUuids": ["payout_transactions_invalid"]}
    assert PaymentPayout.objects.count() == payouts_before
    session.refresh_from_db()
    assert session.payout is None


def test_a_listed_set_replaces_the_sales_of_a_pending_payout_but_not_of_a_paid_one():
    _manager, _school, (_enrollment, _payment, first), (_kept_enrollment, _kept, second) = (
        create_finance_fixture()
    )
    _sale(first)
    _sale(second)
    client = _admin_client()
    payout_uuid = client.post(PAYOUTS_URL, _payout_body(first.seller_account), format="json").data[
        "uuid"
    ]
    url = f"{PAYOUTS_URL}{payout_uuid}/"

    replaced = client.patch(url, {"checkoutSessionUuids": [str(second.uuid)]}, format="json")

    assert replaced.status_code == 200, replaced.data
    assert _uuids(replaced.data) == {str(second.uuid)}
    first.refresh_from_db()
    assert first.payout is None

    assert client.patch(url, {"status": PaymentPayoutStatus.PAID}, format="json").status_code == 200
    refused = client.patch(url, {"checkoutSessionUuids": [str(first.uuid)]}, format="json")
    kept = client.patch(url, {"checkoutSessionUuids": [str(second.uuid)]}, format="json")

    assert refused.status_code == 400
    assert refused.data["codes"] == {"checkoutSessionUuids": ["payout_paid_is_final"]}
    assert kept.status_code == 200, kept.data


def test_a_pending_payout_moved_to_another_seller_settles_that_seller_s_sales():
    _manager, _school, (_enrollment, _payment, sale), _kept = create_finance_fixture()
    _sale(sale)
    other_seller = ensure_school_seller_account(create_school("OSK Przejmująca"))
    other_sale = _copy_sale(sale, "DEMO-PAYOUT-OTHER-SELLER", seller_account=other_seller)
    client = _admin_client()
    payout_uuid = client.post(PAYOUTS_URL, _payout_body(sale.seller_account), format="json").data[
        "uuid"
    ]

    moved = client.patch(
        f"{PAYOUTS_URL}{payout_uuid}/",
        {"sellerAccountUuid": str(other_seller.uuid)},
        format="json",
    )

    assert moved.status_code == 200, moved.data
    assert _uuids(moved.data) == {str(other_sale.uuid)}
    sale.refresh_from_db()
    assert sale.payout is None
