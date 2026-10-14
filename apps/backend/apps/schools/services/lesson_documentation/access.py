"""Lesson-documentation access: a capability, then the member's object scope.

The gates carry the stored reach too, because while they answered by school a branch office could open any lesson's documentation, with the learner's name on it, by uuid.
"""

from ...capabilities import has_capability
from ...permissions import has_school_permission
from ...selectors.branch_scope import within_branch_scope
from ...selectors.object_scope import visible_to
from ...selectors.staff_counts import TEACHING_LESSON_STATUSES


def _is_own_lesson(membership, lesson) -> bool:
    """Object-scope: the lesson is taught by this membership."""
    return bool(lesson.instructor_id and lesson.instructor_id == membership.id)


def _manages_here(membership, record) -> bool:
    """``lessons:manage`` inside the member's reach.

    ``record`` is whichever of the lesson and the enrolment carries the branch.
    """
    return has_capability(membership, "lessons:manage") and within_branch_scope(membership, record)


def can_view_lesson_documentation(membership, lesson) -> bool:
    """Return whether a staff member may open official docs for this lesson.

    Teaching reaches own lessons; the documentation key without it is office standing.
    """

    if _manages_here(membership, lesson):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)

    return has_capability(membership, "action:view_lesson_documentation") and within_branch_scope(
        membership, lesson
    )


def apply_outstanding_documentation_scope(queryset, membership):
    """Scope an outstanding-documentation queryset like a single lesson is scoped.

    Through the shared engine, so a subject with neither key now reaches nothing where the old trailing ``return queryset`` handed them everything.
    """
    # The branch lives on the lesson, not the entry. At the default the list
    # answered 500 for branch-scoped members only, which is why it survived testing.
    return visible_to(
        queryset,
        membership,
        owner_field="lesson__instructor",
        branch_field="lesson__branch",
    )


def can_view_enrollment_documentation(membership, enrollment) -> bool:
    """Whether a staff member may open a student's aggregate documentation card.

    A whole-card gate by decision, not per-lesson scoping: teaching one of the course's lessons grants the full aggregate, because its totals mean nothing narrowed to a subset.
    """

    if _manages_here(membership, enrollment):
        return True
    if has_school_permission(membership, "canTeachLessons"):
        return enrollment.driving_lessons.filter(
            instructor=membership, status__in=TEACHING_LESSON_STATUSES
        ).exists()
    return has_capability(membership, "action:view_lesson_documentation") and within_branch_scope(
        membership, enrollment
    )


def can_view_lesson_teaching_note(membership, lesson) -> bool:
    """Return whether a staff member may see internal teaching notes."""

    if _manages_here(membership, lesson):
        return True
    if has_school_permission(membership, "canViewTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return within_branch_scope(membership, lesson)
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:view_teaching_notes"
    )


def can_edit_lesson_official_entry(membership, lesson) -> bool:
    """Return whether membership may edit formal documentation fields.

    Instructors stay on their own lessons; the office needs the explicit edit key.
    """

    if _manages_here(membership, lesson):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson) and (
            has_school_permission(membership, "canEditLessonDocumentation")
            or has_school_permission(membership, "canSignLessonDocumentation")
        )

    return has_capability(membership, "action:edit_lesson_documentation") and within_branch_scope(
        membership, lesson
    )


def can_edit_lesson_teaching_note(membership, lesson) -> bool:
    if _manages_here(membership, lesson):
        return True
    if has_school_permission(membership, "canEditTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return within_branch_scope(membership, lesson)
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:edit_teaching_notes"
    )


def can_sign_lesson_official_entry(membership, lesson) -> bool:
    # The instructor's signature is that person's own (§ 6 ust. 7), so managing
    # lessons never signs someone else's card.
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:sign_lesson_documentation"
    )


def can_confirm_lesson_student_signature(membership, lesson) -> bool:
    """The office records the learner's paper signature, as does the lesson's instructor."""
    return _manages_here(membership, lesson) or can_sign_lesson_official_entry(membership, lesson)


def can_correct_lesson_official_entry(membership, lesson) -> bool:
    if _manages_here(membership, lesson):
        return True
    if not has_capability(membership, "action:correct_lesson_documentation"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return within_branch_scope(membership, lesson)


def can_export_lesson_official_entry(membership, lesson=None) -> bool:
    """``lesson`` is ``None`` for the bulk export, which has no single branch to
    ask about; every document it collects is gated on its own enrollment."""
    if has_capability(membership, "lessons:manage") and (
        lesson is None or within_branch_scope(membership, lesson)
    ):
        return True
    if not has_capability(membership, "action:export_lesson_documentation"):
        return False
    if lesson is not None and has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return lesson is None or within_branch_scope(membership, lesson)


def can_view_lesson_documentation_audit_log(membership, lesson) -> bool:
    if _manages_here(membership, lesson):
        return True
    if not has_capability(membership, "action:view_lesson_documentation_audit"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return within_branch_scope(membership, lesson)


def can_lock_lesson_official_entry(membership, lesson) -> bool:
    if _manages_here(membership, lesson):
        return True
    return _is_own_lesson(membership, lesson) and has_school_permission(
        membership, "canSignLessonDocumentation"
    )
