from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.db_scope import set_current_user

from ..permissions import has_school_permission
from ..selectors.lessons import get_driving_lesson_queryset
from .lesson_practice_units import (
    calculate_practice_units_from_time_range,
    get_bookable_course_practice_units,
)
from .lessons import (
    expire_unconfirmed_lesson_proposals,
    get_student_response_lesson_statuses,
    respond_to_lesson_proposal,
)
from .student_bookable_slots import build_student_course_lesson_slot_days
from .student_lesson_booking import (
    get_course_assigned_instructor,
    get_course_category,
    get_user_active_course_or_404,
)


def get_student_upcoming_driving_lessons(*, student_user, limit):
    # Lessons are filtered through enrollment__user, so the join lands on a
    # scoped table and an undeclared scope returns an empty list rather than
    # an error: the shape that reads as "this learner has no lessons".
    set_current_user(student_user.pk)
    expire_unconfirmed_lesson_proposals()
    return (
        get_driving_lesson_queryset()
        .filter(
            Q(enrollment__user=student_user) | Q(driving_hour_balance__user=student_user),
            status__in=get_student_response_lesson_statuses(),
            ends_at__gte=timezone.now(),
        )
        .order_by("starts_at")[:limit]
    )


def build_student_course_lesson_slot_response(*, student_user, course_uuid, query):
    enrollment = get_user_active_course_or_404(student_user, course_uuid)
    instructor = get_course_assigned_instructor(enrollment)
    category = get_course_category(enrollment)
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError(
            "Przypisany pracownik nie ma uprawnień instruktora.", code="not_an_instructor"
        )
    if enrollment.category not in instructor.categories:
        raise ValidationError(
            "Przypisany instruktor nie prowadzi lekcji w kategorii tego kursu.",
            code="instructor_category_mismatch",
        )

    duration_units = calculate_practice_units_from_time_range(
        timezone.now(),
        timezone.now() + timedelta(minutes=query["durationMinutes"]),
    )
    bookable_units = get_bookable_course_practice_units(enrollment)
    days = []
    if duration_units <= bookable_units:
        days = build_student_course_lesson_slot_days(
            school=enrollment.school,
            instructor=instructor,
            category=category,
            student_user=student_user,
            date_from=query["dateFrom"],
            date_to=query["dateTo"],
            duration_minutes=query["durationMinutes"],
            step_minutes=query["stepMinutes"],
        )

    return {
        "courseUuid": enrollment.uuid,
        "instructorUuid": instructor.user.uuid,
        "category": enrollment.category,
        "dateFrom": query["dateFrom"],
        "dateTo": query["dateTo"],
        "durationMinutes": query["durationMinutes"],
        "stepMinutes": query["stepMinutes"],
        "durationPracticeUnits": duration_units,
        "bookablePracticeUnits": bookable_units,
        "days": days,
    }


def respond_to_student_course_lesson_proposal(
    *,
    student_user,
    course_uuid,
    lesson_uuid,
    accepted,
):
    # Scope first so the sweep sees this learner's proposals, and sweep outside
    # the transaction: a rollback would undo the expiry the caller is told about.
    set_current_user(student_user.pk)
    expire_unconfirmed_lesson_proposals()
    with transaction.atomic():
        enrollment = get_user_active_course_or_404(
            student_user,
            course_uuid,
            for_update=True,
        )
        lesson = get_object_or_404(
            get_driving_lesson_queryset().select_for_update(of=("self",)),
            uuid=lesson_uuid,
            enrollment=enrollment,
            school=enrollment.school,
        )
        respond_to_lesson_proposal(
            lesson,
            accepted=accepted,
            responded_by=student_user,
        )
    return lesson
