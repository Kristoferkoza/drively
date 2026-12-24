"""Instructor assignment helpers for school student management."""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.models import fit_to_column

from ..models import (
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    CourseInstructorAssignmentHistoryAction,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..selectors.object_scope import instructor_within_branch_scope
from .course_closure import assert_enrollment_open
from .instructor_notifications import (
    get_instructor_display_name,
    notify_about_course_instructor_assignment,
)


def get_assignable_instructor_or_error(membership, instructor_uuid, category: str, *, current=None):
    if not instructor_uuid:
        return None

    instructor = (
        SchoolStaffMembership.objects.select_related("user")
        .filter(
            school=membership.school,
            user__uuid=instructor_uuid,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        .first()
    )
    # Outside the reach answers like a uuid from nowhere, so the refusal never confirms a colleague exists;
    # the instructor already on the course passes, because keeping them assigns nobody new.
    if instructor is None or (
        instructor != current and not instructor_within_branch_scope(membership, instructor)
    ):
        raise ValidationError(
            {"instructorUuid": "Wybrany instruktor jest poza Twoim zakresem."},
            code="instructor_out_of_reach",
        )
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError(
            {"instructorUuid": "Wybrany pracownik nie ma uprawnień instruktora."},
            code="not_an_instructor",
        )
    if category not in (instructor.categories or []):
        raise ValidationError(
            {"instructorUuid": "Instruktor nie prowadzi lekcji dla kategorii kursu."},
            code="instructor_category_mismatch",
        )
    return instructor


def get_instructor_phone(instructor):
    if instructor is None:
        return ""
    return instructor.user.phone or ""


def get_assignment_history_action(
    *, previous_instructor, instructor, note_changed: bool, overrides_preference: bool = False
):
    if previous_instructor == instructor:
        if note_changed:
            return CourseInstructorAssignmentHistoryAction.NOTE_UPDATED
        return None
    if instructor is None:
        return CourseInstructorAssignmentHistoryAction.UNASSIGNED
    if overrides_preference:
        return CourseInstructorAssignmentHistoryAction.PREFERENCE_OVERRIDE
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
def assign_course_instructor(
    enrollment,
    *,
    instructor,
    note: str = "",
    changed_by=None,
    override_reason: str = "",
    learner_consented: bool = False,
):
    """Persist actual instructor assignment chosen by the school.

    Refused once the course is closed, because its register entry already snapshots the instructor and reassigning changed what an ended course printed.

    A learner who named an instructor is not overruled in silence: putting somebody else on the course needs `override_reason`, and the normal way to seat a different instructor is a proposal the learner accepts. The demand is narrow on purpose, only when the instructor actually changes to somebody other than the one picked. Clearing the assignment seats nobody, and editing the note of an assignment that already disagrees with the pick is not a fresh decision, so neither asks for a reason.
    """
    assert_enrollment_open(enrollment)

    previous_instructor = enrollment.assigned_instructor
    previous_note = enrollment.instructor_assignment_note
    normalized_note = note.strip()
    preferred_instructor = enrollment.preferred_instructor
    # `learner_consented` is how an accepted proposal gets through. Without it
    # this guard would refuse the one path it exists to protect: the learner
    # said yes, and seating that instructor is the whole point of asking.
    overrides_preference = (
        not learner_consented
        and instructor is not None
        and preferred_instructor is not None
        and instructor != preferred_instructor
        and instructor != previous_instructor
    )
    normalized_override_reason = override_reason.strip()
    if overrides_preference and not normalized_override_reason:
        raise ValidationError(
            {
                "overrideReason": (
                    "Kursant wybrał innego instruktora. Wyślij propozycję zmiany "
                    "albo podaj powód przypisania wbrew jego wyborowi."
                )
            },
            code="preference_override_requires_reason",
        )
    action = get_assignment_history_action(
        previous_instructor=previous_instructor,
        instructor=instructor,
        note_changed=previous_note != normalized_note,
        overrides_preference=overrides_preference,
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
    enrollment.instructor_name = fit_to_column(
        CourseEnrollment, "instructor_name", get_instructor_display_name(instructor)
    )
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
        CourseInstructorAssignmentHistoryAction.PREFERENCE_OVERRIDE,
    ):
        notify_about_course_instructor_assignment(enrollment, instructor=instructor)
    return enrollment
