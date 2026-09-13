from apps.payments.models import PaymentEntitlement, PaymentSubscription


def get_user_entitlements(user):
    """What one person has bought access to, newest first."""

    return (
        PaymentEntitlement.objects.filter(user=user)
        .select_related("product", "checkout_session", "granted_by")
        .order_by("-created_at")
    )


def get_user_subscriptions(user):
    """The recurring plans one person holds, with what each one is for."""

    return PaymentSubscription.objects.filter(user=user).select_related(
        "product",
        "price",
        "checkout_session",
    )


def get_all_subscriptions():
    """Every recurring plan on the platform, for the internal panel."""

    return PaymentSubscription.objects.select_related(
        "user",
        "product",
        "price",
        "checkout_session",
    )


def get_all_entitlements():
    """Every granted access, including the ones staff granted by hand."""

    return PaymentEntitlement.objects.select_related(
        "user",
        "product",
        "checkout_session",
        "granted_by",
    )
