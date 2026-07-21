"""Background-layer course payments.

Gives each volume `bg-student-*` enrollment a `CoursePayment` dated across the
elapsed months of the current year, so the finance dashboard's month-over-month
revenue chart shows a real trend. `get_school_dashboard_finances`
(apps/backend/apps/schools/selectors/dashboard/finances.py) groups
`CoursePayment.paid_at` by month of the current year, and the ~7 curated
payments alone all land within the last week -- one nonzero bar out of twelve.
Spreading the 40 background payments across the year turns that flat chart into
a demonstrable analytics trend (L26-DATA-05, SEED-009).

A deterministic minority is left FAILED (`CoursePaymentStatus` only has
SUCCEEDED/FAILED -- there is no pending state on this model) so the finance
panel also shows a non-paid state, not only a healthy revenue line. Every row is
registered under the school scenario, so `--reset-demo-school-data` removes them.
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

    Month cycles over ``1..now.month`` (never a future month, always the current
    calendar year the finance chart filters on), so the 40 background payments
    populate every elapsed month instead of piling into one.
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
