from django.db.models import Q
from django.utils import timezone

from ..models import (
    DrivingLesson,
    SchoolStaffMembership,
)
from ..presenters.users import get_user_display_name
from ..selectors.lessons import apply_instructor_lesson_scope
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES


def build_lesson_time_label(lesson):
    start = timezone.localtime(lesson.starts_at)
    end = timezone.localtime(lesson.ends_at)
    return f"{start:%d.%m.%Y} w godzinach {start:%H:%M}-{end:%H:%M}"


def build_lesson_conflict(field, message):
    return {
        "field": field,
        "message": message,
    }


def _describe_conflicting_lesson_student(lesson):
    student = lesson.get_student()
    if student is None:
        return "Kursant nieprzypisany"
    return get_user_display_name(student)


def _describe_conflicting_lesson_instructor(lesson):
    if lesson.instructor_id is None:
        return "Instruktor nieprzypisany"
    return get_user_display_name(lesson.instructor.user)


def _describe_conflict_vehicle(vehicle):
    # the plate is what tells apart two vehicles of the
    # same brand and model, which "brand model" alone (the convention used on
    # the vehicle option list, `lesson_options.py`) cannot.
    label = f"{vehicle.brand} {vehicle.model}"
    return f"{label} {vehicle.registration_number}" if vehicle.registration_number else label


def _conflict_details_visible(lesson, viewer_membership):
    """Whether naming `lesson`'s own counterpart to `viewer_membership` is safe.

    Office scope is per branch, so without this a member could force a conflict against another branch and read a name out of the error for a lesson they cannot open.
    """
    if not isinstance(viewer_membership, SchoolStaffMembership):
        return False
    return apply_instructor_lesson_scope(
        DrivingLesson.objects.filter(pk=lesson.pk), viewer_membership
    ).exists()


def get_lesson_conflict_errors(
    *,
    school,
    starts_at,
    ends_at,
    enrollment,
    driving_hour_balance,
    student_user,
    instructor,
    vehicle,
    excluded_lesson=None,
    include_conflict_details=False,
    viewer_membership=None,
):
    """Find the lesson(s) the requested slot collides with.

    `include_conflict_details` defaults to off because the same function runs for a learner's own booking, where naming the blocking student would leak a peer's identity; the block itself stays school-wide either way.
    """
    queryset = DrivingLesson.objects.filter(
        school=school,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__lt=ends_at,
        ends_at__gt=starts_at,
    ).select_related(
        "instructor__user",
        "enrollment__user",
        "driving_hour_balance__user",
    )
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)

    errors = []
    if student_user:
        conflicting_lesson = (
            queryset.filter(
                Q(enrollment__user=student_user) | Q(driving_hour_balance__user=student_user)
            )
            .order_by("starts_at", "id")
            .first()
        )
        if conflicting_lesson is not None:
            message = "Kursant ma już zaplanowaną lekcję w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    "Kursant ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z instruktorem {_describe_conflicting_lesson_instructor(conflicting_lesson)}."
                )
            errors.append(
                build_lesson_conflict(
                    "drivingHourBalanceUuid" if driving_hour_balance else "enrollmentUuid",
                    message,
                )
            )
    if instructor:
        conflicting_lesson = (
            queryset.filter(instructor=instructor).order_by("starts_at", "id").first()
        )
        if conflicting_lesson is not None:
            message = "Instruktor ma już zaplanowaną lekcję w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    "Instruktor ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z kursantem {_describe_conflicting_lesson_student(conflicting_lesson)}."
                )
            errors.append(build_lesson_conflict("instructorUuid", message))
    if vehicle:
        conflicting_lesson = queryset.filter(vehicle=vehicle).order_by("starts_at", "id").first()
        if conflicting_lesson is not None:
            message = "Pojazd jest już zajęty w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    f"{_describe_conflict_vehicle(vehicle)} ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z kursantem {_describe_conflicting_lesson_student(conflicting_lesson)}."
                )
            errors.append(build_lesson_conflict("vehicleUuid", message))
    return errors
