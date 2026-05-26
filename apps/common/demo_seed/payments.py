from datetime import timedelta

from apps.schools.models import CoursePayment, CoursePaymentStatus

from .constants import FRESH_USER_EMAIL


def create_demo_payments(*, enrollments, now):
    for index, enrollment in enumerate(enrollments, start=1):
        amount = enrollment.total_price or 0
        status = CoursePaymentStatus.SUCCEEDED
        paid_at = now - timedelta(days=index)
        if enrollment.user.email == FRESH_USER_EMAIL:
            status = CoursePaymentStatus.FAILED
            paid_at = None

        CoursePayment.objects.update_or_create(
            provider_reference=f"DEMO-PAYMENT-{enrollment.user.email}-{enrollment.category}",
            defaults={
                "user": enrollment.user,
                "course_offer": enrollment.course_offer,
                "enrollment": enrollment,
                "amount": amount,
                "provider": "DEMO",
                "status": status,
                "failure_reason": "Płatność testowa oczekuje na ponowienie."
                if status == CoursePaymentStatus.FAILED
                else "",
                "paid_at": paid_at,
            },
        )
