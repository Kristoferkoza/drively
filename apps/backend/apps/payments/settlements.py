from django.db import models
from rest_framework import serializers

from .choices import CheckoutSessionStatus, PaymentPayoutStatus, PaymentRefundStatus
from .models import PaymentCheckoutSession, PaymentPayout, PaymentRefund, PaymentSellerAccount
from .refunds import get_loaded_refunded_amount

# A draft, a failed or a cancelled payout settles nothing, so its sales stay pending.
LIVE_PAYOUT_STATUSES = (PaymentPayoutStatus.PENDING, PaymentPayoutStatus.PAID)


def get_succeeded_checkout_sessions_for_seller(seller_account):
    return PaymentCheckoutSession.objects.filter(
        seller_account=seller_account,
        status=CheckoutSessionStatus.SUCCEEDED,
    )


def get_seller_checkout_totals(seller_account) -> dict:
    checkout_totals = get_succeeded_checkout_sessions_for_seller(seller_account).aggregate(
        gross_amount=models.Sum("amount"),
        platform_fee_amount=models.Sum("platform_fee_amount"),
        provider_fee_amount=models.Sum("provider_fee_amount"),
        seller_amount=models.Sum("seller_amount"),
    )
    refund_totals = PaymentRefund.objects.filter(
        seller_account=seller_account,
        status=PaymentRefundStatus.SUCCEEDED,
    ).aggregate(
        gross_amount=models.Sum("amount"),
        platform_fee_amount=models.Sum("platform_fee_amount"),
        provider_fee_amount=models.Sum("provider_fee_amount"),
        seller_amount=models.Sum("seller_amount"),
    )
    return {
        "gross_amount": (
            (checkout_totals["gross_amount"] or 0) - (refund_totals["gross_amount"] or 0)
        ),
        "platform_fee_amount": (
            (checkout_totals["platform_fee_amount"] or 0)
            - (refund_totals["platform_fee_amount"] or 0)
        ),
        "provider_fee_amount": (
            (checkout_totals["provider_fee_amount"] or 0)
            - (refund_totals["provider_fee_amount"] or 0)
        ),
        "seller_amount": (
            (checkout_totals["seller_amount"] or 0) - (refund_totals["seller_amount"] or 0)
        ),
    }


def get_seller_payout_totals(seller_account, *statuses: str) -> dict:
    """Amount and count of one seller's payouts in the given statuses, for every report that shows them."""
    totals = PaymentPayout.objects.filter(
        seller_account=seller_account,
        status__in=statuses,
    ).aggregate(amount=models.Sum("payout_amount"), count=models.Count("id"))
    return {"amount": totals["amount"] or 0, "count": totals["count"]}


def _net_amount(rows) -> int:
    totals = rows.aggregate(
        seller_amount=models.Sum("seller_amount"),
        provider_fee_amount=models.Sum("provider_fee_amount"),
    )
    return (totals["seller_amount"] or 0) - (totals["provider_fee_amount"] or 0)


def get_payout_coverage(covered_sales) -> dict:
    """The net of sales bound to payouts, as each payout period's operator report counts it."""
    covered_refunds = PaymentRefund.objects.filter(
        checkout_session__in=covered_sales,
        status=PaymentRefundStatus.SUCCEEDED,
    )
    # The report of a period nets the refunds made by its end; a later or undated one is the
    # school's debt.
    refunded_after_payout = _net_amount(
        covered_refunds.filter(
            models.Q(processed_at__isnull=True)
            | models.Q(processed_at__date__gt=models.F("checkout_session__payout__period_end"))
        )
    )
    return {
        "covered_amount": (
            _net_amount(covered_sales) - _net_amount(covered_refunds) + refunded_after_payout
        ),
        "refunded_after_payout_amount": refunded_after_payout,
    }


def link_payout_checkout_sessions(payout, checkout_session_uuids=None) -> list[str]:
    """Bind the sales a payout settles: the listed ones, or the seller's free sales of its period."""
    # A sale's lock would not cover the payout joined to it, so two payouts claim one at a time.
    PaymentSellerAccount.objects.select_for_update().filter(pk=payout.seller_account_id).first()
    available = get_succeeded_checkout_sessions_for_seller(payout.seller_account).filter(
        models.Q(payout=payout) | ~models.Q(payout__status__in=LIVE_PAYOUT_STATUSES)
    )
    if checkout_session_uuids is None:
        chosen = available.filter(
            completed_at__date__gte=payout.period_start,
            completed_at__date__lte=payout.period_end,
        )
    else:
        chosen = available.filter(uuid__in=checkout_session_uuids)
    sessions = list(chosen)
    if checkout_session_uuids is not None and len(sessions) != len(set(checkout_session_uuids)):
        raise serializers.ValidationError(
            {
                "checkoutSessionUuids": [
                    "Wypłata obejmuje tylko opłacone sprzedaże swojego konta, "
                    "których nie rozlicza już inna wypłata."
                ]
            },
            code="payout_transactions_invalid",
        )
    session_ids = [session.pk for session in sessions]
    payout.checkout_sessions.exclude(pk__in=session_ids).update(payout=None)
    PaymentCheckoutSession.objects.filter(pk__in=session_ids).update(payout=payout)
    return sorted(str(session.uuid) for session in sessions)


def build_empty_seller_settlement_summary() -> dict:
    return {
        "sellerAccountUuid": None,
        "sellerName": "",
        "sellerStatus": "",
        "provider": "",
        "providerAccountId": "",
        "onboardingStatus": "",
        "settlementModel": "",
        "payoutsManagedByProvider": True,
        "currency": "PLN",
        "grossAmount": 0,
        "platformFeeAmount": 0,
        "providerFeeAmount": 0,
        "sellerAmount": 0,
        "providerNetAmount": 0,
        "providerPaidAmount": 0,
        "providerScheduledAmount": 0,
        "operatorDifferenceAmount": 0,
        "refundedAfterPayoutAmount": 0,
        "providerPendingAmount": 0,
        "owedToPlatformAmount": 0,
        "lastProviderPayout": None,
    }


def build_seller_settlement_summary(seller_account) -> dict:
    if seller_account is None:
        return build_empty_seller_settlement_summary()

    checkout_totals = get_seller_checkout_totals(seller_account)
    provider_paid_amount = get_seller_payout_totals(seller_account, PaymentPayoutStatus.PAID)[
        "amount"
    ]
    provider_scheduled_amount = get_seller_payout_totals(
        seller_account, PaymentPayoutStatus.PENDING
    )["amount"]
    seller_amount = checkout_totals["seller_amount"] or 0
    provider_fee_amount = checkout_totals["provider_fee_amount"] or 0
    # Signed: a refund that keeps the commission can cost the school more than the sale earned.
    provider_net_amount = seller_amount - provider_fee_amount
    coverage = get_payout_coverage(
        get_succeeded_checkout_sessions_for_seller(seller_account).filter(
            payout__status__in=LIVE_PAYOUT_STATUSES
        )
    )
    # What the school is still owed once every payout is counted; below zero it owes the platform.
    balance = provider_net_amount - coverage["covered_amount"]
    last_payout = (
        PaymentPayout.objects.filter(seller_account=seller_account)
        .order_by("-paid_at", "-created_at")
        .first()
    )

    return {
        "sellerAccountUuid": seller_account.uuid,
        "sellerName": seller_account.display_name,
        "sellerStatus": seller_account.status,
        "provider": seller_account.provider,
        "providerAccountId": seller_account.provider_account_id,
        "onboardingStatus": seller_account.onboarding_status,
        "settlementModel": seller_account.settlement_model,
        "payoutsManagedByProvider": seller_account.payouts_managed_by_provider,
        "currency": seller_account.currency,
        "grossAmount": checkout_totals["gross_amount"] or 0,
        "platformFeeAmount": checkout_totals["platform_fee_amount"] or 0,
        "providerFeeAmount": provider_fee_amount,
        "sellerAmount": seller_amount,
        "providerNetAmount": provider_net_amount,
        "providerPaidAmount": provider_paid_amount,
        "providerScheduledAmount": provider_scheduled_amount,
        "operatorDifferenceAmount": (
            coverage["covered_amount"] - provider_paid_amount - provider_scheduled_amount
        ),
        "refundedAfterPayoutAmount": coverage["refunded_after_payout_amount"],
        "providerPendingAmount": max(0, balance),
        "owedToPlatformAmount": max(0, -balance),
        "lastProviderPayout": serialize_payout_for_summary(last_payout),
    }


def serialize_payout_for_summary(payout) -> dict | None:
    if payout is None:
        return None
    return {
        "uuid": payout.uuid,
        "status": payout.status,
        "periodStart": payout.period_start,
        "periodEnd": payout.period_end,
        "grossAmount": payout.gross_amount,
        "platformFeeAmount": payout.platform_fee_amount,
        "providerFeeAmount": payout.provider_fee_amount,
        "sellerAmount": payout.seller_amount,
        "payoutAmount": payout.payout_amount,
        "currency": payout.currency,
        "payoutReference": payout.payout_reference,
        "scheduledAt": payout.scheduled_at,
        "paidAt": payout.paid_at,
        "notes": payout.notes,
    }


def serialize_checkout_session_for_settlement(session: PaymentCheckoutSession) -> dict:
    return {
        "uuid": session.uuid,
        "providerReference": session.provider_reference,
        "productName": session.product.name,
        "sourceType": session.source_type,
        "sourceLabel": session.source_label,
        "amount": session.amount,
        "platformFeeAmount": session.platform_fee_amount,
        "providerFeeAmount": session.provider_fee_amount,
        "sellerAmount": session.seller_amount,
        "providerNetAmount": max(0, session.seller_amount - session.provider_fee_amount),
        "refundedAmount": get_loaded_refunded_amount(session),
        "currency": session.currency,
        "completedAt": session.completed_at,
    }


def build_seller_settlement_details(
    seller_account,
    *,
    transactions_limit=20,
    payouts_limit=20,
) -> dict:
    if seller_account is None:
        return {
            "summary": build_empty_seller_settlement_summary(),
            "providerPayouts": [],
            "providerPayoutsTotalCount": 0,
            "transactions": [],
            "transactionsTotalCount": 0,
        }

    payouts = PaymentPayout.objects.filter(seller_account=seller_account).order_by(
        "-period_end",
        "-created_at",
    )
    transactions = (
        get_succeeded_checkout_sessions_for_seller(seller_account)
        .select_related("product")
        .prefetch_related("refunds")
        .order_by("-completed_at", "-created_at")
    )

    return {
        "summary": build_seller_settlement_summary(seller_account),
        "providerPayouts": [
            serialize_payout_for_summary(payout) for payout in payouts[:payouts_limit]
        ],
        "providerPayoutsTotalCount": payouts.count(),
        "transactions": [
            serialize_checkout_session_for_settlement(session)
            for session in transactions[:transactions_limit]
        ],
        "transactionsTotalCount": transactions.count(),
    }
