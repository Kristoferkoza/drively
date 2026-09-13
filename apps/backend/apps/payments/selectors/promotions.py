from apps.payments.models import PaymentPromotionCode, PaymentPromotionRedemption


def get_user_promotion_redemptions(user):
    """The codes one person has used, newest first."""

    return (
        PaymentPromotionRedemption.objects.filter(user=user)
        .select_related(
            "promotion_code",
            "checkout_session",
            "bonus_entitlement",
        )
        .order_by("-created_at")
    )


def get_all_promotion_redemptions():
    """Every redemption on the platform, with who made it."""

    return PaymentPromotionRedemption.objects.select_related(
        "promotion_code",
        "user",
        "checkout_session",
        "bonus_entitlement",
    )


def get_all_promotion_codes():
    """Every promotion code, with what it applies to and what it has given away."""

    return PaymentPromotionCode.objects.select_related(
        "applies_to_product",
        "applies_to_price",
        "bonus_product",
    ).prefetch_related("redemptions")
