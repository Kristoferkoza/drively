"""Instructor assignment helpers for school student management."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..models import SchoolStaffMembership


def get_assignable_instructors(school, category: str | None = None):
    """Return active staff members who can teach lessons for the category."""

    instructors = (
        SchoolStaffMembership.objects.filter(school=school, is_active=True)
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    return [
        instructor
        for instructor in instructors
        if has_school_permission(instructor, "canTeachLessons")
        and (not category or category in (instructor.categories or []))
    ]


def get_assignable_instructor_or_error(school, instructor_uuid, category: str):
    if not instructor_uuid:
        return None

    instructor = (
        SchoolStaffMembership.objects.select_related("user")
        .filter(school=school, user__uuid=instructor_uuid, is_active=True)
        .first()
    )
    if instructor is None:
        raise ValidationError(
            {"instructorUuid": "Wybrany instruktor nie należy do tej szkoły."}
        )
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError(
            {"instructorUuid": "Wybrany pracownik nie ma uprawnień instruktora."}
        )
    if category not in (instructor.categories or []):
        raise ValidationError(
            {"instructorUuid": "Instruktor nie prowadzi lekcji dla kategorii kursu."}
        )
    return instructor


def get_instructor_display_name(instructor):
    if instructor is None:
        return ""
    return get_user_display_name(instructor.user)


def get_instructor_phone(instructor):
    if instructor is None:
        return ""
    return instructor.user.phone or ""


def assign_course_instructor(enrollment, *, instructor, note: str = ""):
    """Persist actual instructor assignment chosen by the school."""

    enrollment.assigned_instructor = instructor
    enrollment.assigned_instructor_at = timezone.now() if instructor else None
    enrollment.instructor_assignment_note = note.strip()
    enrollment.instructor_name = get_instructor_display_name(instructor)
    enrollment.instructor_phone = get_instructor_phone(instructor)
    enrollment.save(
        update_fields=[
            "assigned_instructor",
            "assigned_instructor_at",
            "instructor_assignment_note",
            "instructor_name",
            "instructor_phone",
            "updated_at",
        ]
    )
    return enrollment
