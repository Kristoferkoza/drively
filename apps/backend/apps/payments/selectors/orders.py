from apps.payments.models import (
    PaymentBillingDocument,
    PaymentCheckoutSession,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentTransaction,
)


def get_user_billing_documents(user):
    """The invoices and receipts one person may download, newest issue first."""

    return (
        PaymentBillingDocument.objects.filter(user=user)
        .select_related("checkout_session", "order")
        .order_by("-issue_date", "-created_at")
    )


def _checkout_session_queryset():
    """A checkout with everything hanging off it: money, documents, complaints.

    Unordered on purpose, because the caller that lists them sorts, and the caller that reads one by uuid would pay for a sort it never uses.
    """

    return PaymentCheckoutSession.objects.select_related(
        "product",
        "price",
        "seller_account",
        "commission_policy",
        "provider_fee_policy",
        "promotion_code",
        "order",
    ).prefetch_related(
        "transactions",
        "order__lines",
        "refunds",
        "consents",
        "billing_documents__order",
        "promotion_redemptions__promotion_code",
        "promotion_redemptions__bonus_entitlement",
        "complaints",
    )


def get_user_checkout_sessions(user):
    """One person's own checkouts."""

    return _checkout_session_queryset().filter(user=user)


def get_all_checkout_sessions():
    """Every checkout, as the internal payments panel reads them.

    Across users on purpose: the reader is Drively staff resolving a payment that somebody else made.
    """

    return _checkout_session_queryset()


def get_all_orders():
    """Every order with its lines, for the internal panel."""

    return PaymentOrder.objects.select_related("user", "checkout_session").prefetch_related("lines")


def get_all_transactions():
    """Every provider transaction, named by the checkout it belongs to."""

    return PaymentTransaction.objects.select_related(
        "checkout_session",
        "checkout_session__user",
        "checkout_session__product",
    )


def get_all_refunds():
    """Every refund, with the checkout, order and transaction it undoes."""

    return PaymentRefund.objects.select_related("checkout_session", "order", "transaction")


def get_all_provider_events():
    """Every webhook the provider sent, with what it settled."""

    return PaymentProviderEvent.objects.select_related(
        "checkout_session",
        "checkout_session__user",
        "transaction",
        "refund",
    )
