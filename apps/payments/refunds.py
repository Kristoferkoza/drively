from django.db import models

from .choices import PaymentRefundStatus
from .models import PaymentCheckoutSession, PaymentRefund


def get_succeeded_refunds_for_session(session: PaymentCheckoutSession):
    return session.refunds.filter(status=PaymentRefundStatus.SUCCEEDED)


def get_refunded_amount_for_session(session: PaymentCheckoutSession) -> int:
    return (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status=PaymentRefundStatus.SUCCEEDED,
        ).aggregate(amount=models.Sum("amount"))["amount"]
        or 0
    )


def get_refundable_amount_for_session(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - get_refunded_amount_for_session(session))
