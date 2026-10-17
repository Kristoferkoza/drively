"""Courses the demo school closed two years ago, each paid so none reads as arrears."""

from datetime import timedelta

from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePayment,
    CoursePaymentStatus,
)

from ..enrollments import close_demo_enrollment, get_default_variant
from ..registry import register
from ..time_helpers import demo_datetime_at
from .constants import (
    BACKGROUND_ARCHIVED_COURSE_COUNT,
    background_archived_email,
    background_instructor_count,
    background_student_count,
)
from .people import BackgroundInstructor, create_background_user

# More than a year before the oldest start elsewhere in the seed (365 days), so
# these fill register years of their own and no frozen ordinal collides.
_OLDEST_START_DAYS_AGO = 830
_START_SPACING_DAYS = 7
_COURSE_LENGTH_DAYS = 100


def create_background_archived_courses(
    *,
    school,
    offer,
    instructors: list[BackgroundInstructor],
    now,
    scenario_key: str = "",
    presentation: bool = False,
) -> None:
    # Past the running roster, so no archived learner shares a name with one.
    first_person_index = background_instructor_count() + background_student_count()
    variant = get_default_variant(offer)
    # Oldest first: closing gives out the register numbers, so they follow the start dates.
    for index in range(BACKGROUND_ARCHIVED_COURSE_COUNT):
        started_days_ago = _OLDEST_START_DAYS_AGO - index * _START_SPACING_DAYS
        user = create_background_user(
            email=background_archived_email(index),
            index=first_person_index + index,
            varied=presentation,
        )
        enrollment, _ = CourseEnrollment.objects.update_or_create(
            user=user,
            school=school,
            category="B",
            defaults={
                "course_offer": offer,
                "course_variant": variant,
                "course_label": offer.display_name,
                "status": CourseEnrollmentStatus.INACTIVE,
                "assigned_instructor": instructors[index % len(instructors)].membership,
                "assigned_instructor_at": demo_datetime_at(
                    now, days_offset=-started_days_ago, hour=9
                ),
                "instructor_name": "",
                "instructor_phone": "",
                "selected_service_addons": [],
                "total_price": offer.base_price,
                "started_at": timezone.localdate(now) - timedelta(days=started_days_ago),
                "theory_done": 26,
                "theory_required": 26,
                "first_aid_done": 4,
                "first_aid_required": 4,
                "practice_done": 30,
                "practice_required": 30,
                # The register prints this copy; a live profile no longer exists for a closed course.
                "closed_pkk_number": f"9361251231{index + 1:010d}" if presentation else "",
            },
        )
        payment, _ = CoursePayment.objects.update_or_create(
            provider_reference=f"DEMO-ARCHIVED-PAYMENT-{user.email}",
            defaults={
                "user": user,
                "course_offer": offer,
                "enrollment": enrollment,
                "amount": enrollment.total_price or 0,
                "provider": "DEMO",
                "status": CoursePaymentStatus.SUCCEEDED,
                "failure_reason": "",
                "paid_at": demo_datetime_at(now, days_offset=-started_days_ago, hour=12),
            },
        )
        close_demo_enrollment(
            enrollment,
            reason=CourseClosureReason.COMPLETED,
            closed_at=demo_datetime_at(
                now, days_offset=_COURSE_LENGTH_DAYS - started_days_ago, hour=12
            ),
            note="Szkolenie ukończone, kursant zdał egzamin państwowy.",
        )
        if scenario_key:
            register(scenario_key, user)
            register(scenario_key, enrollment)
            register(scenario_key, payment)
