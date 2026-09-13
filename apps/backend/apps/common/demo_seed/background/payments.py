"""Background-layer course payments.

One payment per background enrollment, dated across the elapsed months of the year, because the curated ones all land in the last week and leave the revenue chart with a single bar; a deterministic minority stays FAILED so the panel shows a non-paid state too, and every row is registered so a reset removes it.
"""

from __future__ import annotations

from typing import Any

from apps.schools.models import CourseEnrollment, CoursePayment, CoursePaymentStatus

from ..payments import get_course_payment_failure_reason
from ..registry import register
from .constants import BACKGROUND_STUDENT_EMAIL_PREFIX

# Every 11th background payment (offset 5) is FAILED, so a failed-payment state
# is represented without denting the revenue trend the rest of the batch draws.
_FAILED_EVERY = 11


def _background_payment_status(index: int) -> str:
    if index % _FAILED_EVERY == 5:
        return CoursePaymentStatus.FAILED
    return CoursePaymentStatus.SUCCEEDED


def _background_paid_at(now: Any, index: int):
    """A SUCCEEDED payment date within the elapsed months of the current year.

    The month cycles over the elapsed ones of the current year, which the finance chart filters on, so the payments populate each instead of piling into one.
    """
    month = 1 + (index % now.month)
    day = 1 + (index * 3) % 27
    return now.replace(month=month, day=day, hour=12, minute=0, second=0, microsecond=0)


def create_background_payments(*, school, now: Any, scenario_key: str = "") -> None:
    enrollments = (
        CourseEnrollment.objects.filter(
            school=school,
            user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX,
        )
        .select_related("user", "course_offer")
        .order_by("id")
    )
    for index, enrollment in enumerate(enrollments):
        status = _background_payment_status(index)
        paid_at = (
            _background_paid_at(now, index) if status == CoursePaymentStatus.SUCCEEDED else None
        )
        payment, _ = CoursePayment.objects.update_or_create(
            provider_reference=f"DEMO-BG-PAYMENT-{enrollment.user.email}-{enrollment.category}",
            defaults={
                "user": enrollment.user,
                "course_offer": enrollment.course_offer,
                "enrollment": enrollment,
                "amount": enrollment.total_price or 0,
                "provider": "DEMO",
                "status": status,
                "failure_reason": get_course_payment_failure_reason(status),
                "paid_at": paid_at,
            },
        )
        if scenario_key:
            register(scenario_key, payment)
