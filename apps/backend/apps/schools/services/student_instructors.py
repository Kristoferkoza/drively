"""Instructor assignment helpers for school student management."""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import (
    CourseInstructorAssignmentHistory,
    CourseInstructorAssignmentHistoryAction,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..selectors.staff_counts import with_active_students_count
from .course_closure import assert_enrollment_open
from .instructor_notifications import notify_about_course_instructor_assignment


def get_assignable_instructors(school, category: str | None = None):
    """Return active staff members who can teach lessons for the category."""

    instructors = (
        with_active_students_count(
            SchoolStaffMembership.objects.filter(
                school=school,
                status=SchoolStaffMembershipStatus.ACTIVE,
            )
        )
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
        .filter(
            school=school,
            user__uuid=instructor_uuid,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        .first()
    )
    if instructor is None:
        raise ValidationError({"instructorUuid": "Wybrany instruktor nie należy do tej szkoły."})
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError({"instructorUuid": "Wybrany pracownik nie ma uprawnień instruktora."})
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


def get_assignment_history_action(*, previous_instructor, instructor, note_changed: bool):
    if previous_instructor == instructor:
        if note_changed:
            return CourseInstructorAssignmentHistoryAction.NOTE_UPDATED
        return None
    if instructor is None:
        return CourseInstructorAssignmentHistoryAction.UNASSIGNED
    if previous_instructor is None:
        return CourseInstructorAssignmentHistoryAction.ASSIGNED
    return CourseInstructorAssignmentHistoryAction.CHANGED


def create_assignment_history_entry(
    enrollment,
    *,
    previous_instructor,
    instructor,
    changed_by=None,
    action,
    note: str,
):
    if action is None:
        return None

    return CourseInstructorAssignmentHistory.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        previous_instructor=previous_instructor,
        assigned_instructor=instructor,
        changed_by=changed_by,
        action=action,
        note=note,
    )


@transaction.atomic
def assign_course_instructor(enrollment, *, instructor, note: str = "", changed_by=None):
    """Persist actual instructor assignment chosen by the school.

    QA-WEB-077: a closed course's register entry already snapshots its
    instructor; reassigning one afterwards used to succeed and quietly change
    what the register printed for a course that had already ended.
    """
    assert_enrollment_open(enrollment)

    previous_instructor = enrollment.assigned_instructor
    previous_note = enrollment.instructor_assignment_note
    normalized_note = note.strip()
    action = get_assignment_history_action(
        previous_instructor=previous_instructor,
        instructor=instructor,
        note_changed=previous_note != normalized_note,
    )

    assignment_started_at = None
    if instructor is not None:
        assignment_started_at = (
            enrollment.assigned_instructor_at
            if previous_instructor == instructor and enrollment.assigned_instructor_at
            else timezone.now()
        )

    enrollment.assigned_instructor = instructor
    enrollment.assigned_instructor_at = assignment_started_at
    enrollment.instructor_assignment_note = normalized_note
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
    create_assignment_history_entry(
        enrollment,
        previous_instructor=previous_instructor,
        instructor=instructor,
        changed_by=changed_by,
        action=action,
        note=normalized_note,
    )
    if action in (
        CourseInstructorAssignmentHistoryAction.ASSIGNED,
        CourseInstructorAssignmentHistoryAction.CHANGED,
    ):
        notify_about_course_instructor_assignment(enrollment, instructor=instructor)
    return enrollment
