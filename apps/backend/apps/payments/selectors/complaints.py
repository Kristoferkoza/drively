from apps.payments.models import PaymentComplaint


def get_user_complaints(user, checkout_session):
    """What one person has already claimed about one checkout."""

    return PaymentComplaint.objects.filter(user=user, checkout_session=checkout_session)


def get_all_complaints():
    """Every complaint, newest first, with who filed it and what it settled."""

    return PaymentComplaint.objects.select_related(
        "user",
        "checkout_session",
        "refund",
        "handled_by",
    ).order_by("-created_at")
