from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from django.utils import timezone

from apps.common.brand import BRAND_NAME, BRAND_SLUG
from apps.licensing.services import get_first_aid_required_hours
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingSchool,
)
from apps.schools.services.documents import ensure_school_course_documents
from apps.users.models import User


def delete_generated_practical_exam_attempts(school: DrivingSchool) -> None:
    CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith=f"seed-{school.slug}-word-",
        user__email__endswith=f"@{BRAND_SLUG}.test",
    ).delete()


def upsert_practical_exam_attempts(
    school: DrivingSchool,
    school_data: dict[str, Any],
) -> None:
    active_offers = list(
        school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")
    )
    if not active_offers:
        return

    finalized_attempts = 64 if school.is_active else 8
    scheduled_attempts = 10 if school.is_active else 1
    cancelled_attempts = 6 if school.is_active else 1
    target_pass_rate = int(school_data["pass_rate"])
    passed_attempts = round(finalized_attempts * target_pass_rate / 100)

    statuses = (
        [CourseExamStatus.PASSED] * passed_attempts
        + [CourseExamStatus.FAILED] * (finalized_attempts - passed_attempts)
        + [CourseExamStatus.SCHEDULED] * scheduled_attempts
        + [CourseExamStatus.CANCELLED] * cancelled_attempts
    )

    for index, status in enumerate(statuses, start=1):
        offer = active_offers[(index - 1) % len(active_offers)]
        user = upsert_seed_exam_user(school_data, index)
        # QA-WEB-086: first aid is carved out of the offer's theory total
        # rather than added on top of it, the same split the real checkout
        # applies (apps.schools.serializers.enrollments.create).
        first_aid_required = get_first_aid_required_hours(offer.category.code)
        theory_required = max(offer.theory_hours - first_aid_required, 0)
        enrollment, _ = CourseEnrollment.objects.update_or_create(
            user=user,
            school=school,
            category=offer.category.code,
            defaults={
                "course_offer": offer,
                "course_label": offer.display_name,
                "status": (
                    CourseEnrollmentStatus.INACTIVE
                    if status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}
                    else CourseEnrollmentStatus.ACTIVE
                ),
                "instructor_name": f"Instruktor {BRAND_NAME}",
                "instructor_phone": school.phone,
                "selected_service_addons": [],
                "total_price": offer.base_price,
                "started_at": date(2025, 1, 1) + timedelta(days=index % 180),
                "last_lesson_at": timezone.make_aware(timezone.datetime(2026, 1, 1, 12, 0))
                + timedelta(days=index),
                "next_lesson_at": None,
                "theory_done": theory_required,
                "theory_required": theory_required,
                "first_aid_done": first_aid_required,
                "first_aid_required": first_aid_required,
                "practice_done": 30,
                "practice_required": 30,
            },
        )
        scheduled_at = timezone.make_aware(timezone.datetime(2026, 1, 15, 9, 0)) + timedelta(
            days=index * 3, hours=index % 5
        )
        if status == CourseExamStatus.SCHEDULED:
            scheduled_at = timezone.make_aware(timezone.datetime(2026, 9, 1, 9, 0)) + timedelta(
                days=index, hours=index % 5
            )

        CourseExam.objects.update_or_create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            scheduled_at=scheduled_at,
            defaults={
                "status": status,
                "theory_points": None,
                "practice_passed": (
                    True
                    if status == CourseExamStatus.PASSED
                    else False if status == CourseExamStatus.FAILED else None
                ),
                "result_note": get_practical_attempt_seed_note(index, status),
            },
        )

    # QA-49: this is the fifth path that creates a course, and like the demo
    # seed it writes the row itself instead of going through either enrollment
    # service. The documents list used to fill the placeholders in on the first
    # read; it no longer writes, so they are created here, once, after the loop.
    ensure_school_course_documents(school)


def upsert_seed_exam_user(school_data: dict[str, Any], index: int):
    email = f"seed-{school_data['key']}-word-{index:03d}@{BRAND_SLUG}.test"
    user, created = User.objects.update_or_create(
        email=email,
        defaults={
            "first_name": f"Kursant {index:03d}",
            "last_name": school_data["city"],
            "is_active": True,
            "birth_date": date(1998, 1, 1) + timedelta(days=index),
        },
    )
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    return user


def get_practical_attempt_seed_note(index: int, status: str) -> str:
    if status == CourseExamStatus.PASSED:
        return "Egzamin praktyczny WORD zaliczony w seedzie publicznym."
    if status == CourseExamStatus.FAILED:
        reason = (
            "plac manewrowy",
            "wymuszenie pierwszeństwa",
            "zgaśnięcie silnika na skrzyżowaniu",
            "nieprawidłowa obserwacja",
        )[index % 4]
        return f"Egzamin praktyczny WORD niezaliczony: {reason}."
    if status == CourseExamStatus.CANCELLED:
        return "Termin odwołany przed rozpoczęciem egzaminu."
    return "Zaplanowany termin egzaminu praktycznego WORD."
