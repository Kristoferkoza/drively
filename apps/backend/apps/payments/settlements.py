from django.db import models

from .choices import CheckoutSessionStatus, PaymentPayoutStatus, PaymentRefundStatus
from .models import PaymentCheckoutSession, PaymentPayout, PaymentRefund
from .refunds import get_refunded_amount_for_session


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
        "providerPendingAmount": 0,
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
    provider_net_amount = max(0, seller_amount - provider_fee_amount)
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
        "providerPendingAmount": max(
            0,
            provider_net_amount - provider_paid_amount - provider_scheduled_amount,
        ),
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
        "refundedAmount": get_refunded_amount_for_session(session),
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
