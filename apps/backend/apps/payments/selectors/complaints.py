from django.db.models import Case, F, When

from apps.payments.complaints import PAYMENT_COMPLAINT_OPEN_STATUSES
from apps.payments.models import PaymentComplaint


def get_user_complaints(user, checkout_session):
    """What one person has already claimed about one checkout."""

    return (
        PaymentComplaint.objects.filter(user=user, checkout_session=checkout_session)
        .select_related("checkout_session")
        .prefetch_related("checkout_session__refunds")
    )


def get_all_complaints():
    """Every complaint with who filed it and what it settled, the longest waiting open one first."""

    return (
        PaymentComplaint.objects.select_related(
            "user",
            "checkout_session",
            "refund",
            "handled_by",
        )
        .prefetch_related("checkout_session__refunds")
        .annotate(
            open_since=Case(
                When(status__in=PAYMENT_COMPLAINT_OPEN_STATUSES, then=F("created_at")),
            )
        )
        # Closed complaints follow the open ones, newest first.
        .order_by(F("open_since").asc(nulls_last=True), "-created_at")
    )
