"""Lesson-documentation access helpers (ABAC-01 layer 1 x object-scope).

Each helper decomposes into: the ``lessons:manage`` capability (full, unscoped
access), then object-scope — a teaching member reaches only their own lessons
(``_is_own_lesson``) — then a named documentation *action* capability or the raw
office key for the remaining office path. The manage/teach branches are peeled
first, so a trailing action capability (a group that folds in ``canManageLessons``
/ ``canTeachLessons``) reduces to exactly the office key it replaces — the
migration widens or narrows no gate. ``_is_own_lesson`` is the reference
object-scope primitive that ABAC-02 generalizes across modules.
"""

from ...capabilities import has_capability
from ...permissions import has_school_permission
from ...selectors.object_scope import visible_to


def _is_own_lesson(membership, lesson) -> bool:
    """Object-scope: the lesson is taught by this membership."""
    return bool(lesson.instructor_id and lesson.instructor_id == membership.id)


def can_view_lesson_documentation(membership, lesson) -> bool:
    """Return whether a staff member may open official docs for this lesson.

    Teaching permissions are scoped to the instructor's own lessons. A broad
    documentation permission without teaching permission is intended for office
    roles that can read official entries across the school.
    """

    if has_capability(membership, "lessons:manage"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)

    return has_capability(membership, "action:view_lesson_documentation")


def apply_outstanding_documentation_scope(queryset, membership):
    """Scope an outstanding-documentation queryset the same way
    ``can_view_lesson_documentation`` scopes a single lesson (SEC-08).

    A teaching member (``canTeachLessons`` without ``canManageLessons``) sees
    only entries of their own lessons — not the whole school's students' PII;
    ``canManageLessons`` and office documentation-view roles see everything. The
    queryset must expose a ``lesson`` relation to a ``DrivingLesson``.

    Scoped by the shared ABAC-02 engine, which moves this gate deliberately
    (owner decision, 2026-07-21: roles, not individual keys). Two shifts, both
    accepted rather than accidental:

    * a member holding only ``canViewLessonDocumentation`` no longer reaches the
      whole school — reading everyone's documentation is office standing, and
      that key alone does not confer it;
    * a member holding ``canTeachLessons`` *and* office standing now reaches the
      school rather than only their own lessons — most-permissive means the
      office half is not cancelled by the teaching half.

    A subject with neither now reaches nothing, where the old trailing
    ``return queryset`` handed them everything.
    """
    # The branch lives on the lesson, not on the entry. Left at the default
    # ``branch``, an office member scoped to one branch produced a filter on a
    # column this model does not have, so the outstanding-documentation list
    # answered 500 for exactly those members - and only for them, which is why
    # it survived normal testing.
    return visible_to(
        queryset,
        membership,
        owner_field="lesson__instructor",
        branch_field="lesson__branch",
    )


def can_view_enrollment_documentation(membership, enrollment) -> bool:
    """Whether a staff member may open a student's aggregate documentation card.

    Access mirrors ``can_view_lesson_documentation`` at the enrollment level:
    ``canManageLessons`` and office ``canViewLessonDocumentation`` roles read every
    card; a teaching member (``canTeachLessons`` without ``canManageLessons``)
    reaches it only for an enrollment they actually teach, else 403 (SEC-04).

    This is deliberately a whole-card access gate, not per-lesson content scoping
    (owner decision 2026-07-20): teaching at least one of the enrollment's lessons
    grants the FULL aggregate — including co-instructors' entries — because the
    card is a whole-course export-readiness view whose totals and completeness are
    meaningless if narrowed to one instructor's subset of lessons.
    """

    if has_capability(membership, "lessons:manage"):
        return True
    if has_school_permission(membership, "canTeachLessons"):
        return enrollment.driving_lessons.filter(instructor=membership).exists()
    return has_capability(membership, "action:view_lesson_documentation")


def can_view_lesson_teaching_note(membership, lesson) -> bool:
    """Return whether a staff member may see internal teaching notes."""

    if has_capability(membership, "lessons:manage"):
        return True
    if has_school_permission(membership, "canViewTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:view_teaching_notes"
    )


def can_edit_lesson_official_entry(membership, lesson) -> bool:
    """Return whether membership may edit formal documentation fields.

    Instructors are always scoped to their own lessons. Office roles without
    teaching permissions can edit formal entries only when the explicit edit
    permission is enabled.
    """

    if has_capability(membership, "lessons:manage"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson) and (
            has_school_permission(membership, "canEditLessonDocumentation")
            or has_school_permission(membership, "canSignLessonDocumentation")
        )

    return has_capability(membership, "action:edit_lesson_documentation")


def can_edit_lesson_teaching_note(membership, lesson) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    if has_school_permission(membership, "canEditTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:edit_teaching_notes"
    )


def can_sign_lesson_official_entry(membership, lesson) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    return _is_own_lesson(membership, lesson) and has_capability(
        membership, "action:sign_lesson_documentation"
    )


def can_correct_lesson_official_entry(membership, lesson) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    if not has_capability(membership, "action:correct_lesson_documentation"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return True


def can_export_lesson_official_entry(membership, lesson=None) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    if not has_capability(membership, "action:export_lesson_documentation"):
        return False
    if lesson is not None and has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return True


def can_view_lesson_documentation_audit_log(membership, lesson) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    if not has_capability(membership, "action:view_lesson_documentation_audit"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return _is_own_lesson(membership, lesson)
    return True


def can_lock_lesson_official_entry(membership, lesson) -> bool:
    if has_capability(membership, "lessons:manage"):
        return True
    return _is_own_lesson(membership, lesson) and has_school_permission(
        membership, "canSignLessonDocumentation"
    )
