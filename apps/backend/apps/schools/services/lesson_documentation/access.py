from ...permissions import has_school_permission


def can_view_lesson_documentation(membership, lesson) -> bool:
    """Return whether a staff member may open official docs for this lesson.

    Teaching permissions are scoped to the instructor's own lessons. A broad
    documentation permission without teaching permission is intended for office
    roles that can read official entries across the school.
    """

    if has_school_permission(membership, "canManageLessons"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)

    return bool(has_school_permission(membership, "canViewLessonDocumentation"))


def apply_outstanding_documentation_scope(queryset, membership):
    """Scope an outstanding-documentation queryset the same way
    ``can_view_lesson_documentation`` scopes a single lesson (SEC-08).

    A teaching member (``canTeachLessons`` without ``canManageLessons``) sees
    only entries of their own lessons — not the whole school's students' PII;
    ``canManageLessons`` and office documentation-view roles see everything. The
    queryset must expose a ``lesson`` relation to a ``DrivingLesson``.
    """
    if has_school_permission(membership, "canManageLessons"):
        return queryset
    if has_school_permission(membership, "canTeachLessons"):
        return queryset.filter(lesson__instructor=membership)
    return queryset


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

    if has_school_permission(membership, "canManageLessons"):
        return True
    if has_school_permission(membership, "canTeachLessons"):
        return enrollment.driving_lessons.filter(instructor=membership).exists()
    return bool(has_school_permission(membership, "canViewLessonDocumentation"))


def can_view_lesson_teaching_note(membership, lesson) -> bool:
    """Return whether a staff member may see internal teaching notes."""

    if has_school_permission(membership, "canManageLessons"):
        return True
    if has_school_permission(membership, "canViewTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canViewTeachingNotes")
        )
    )


def can_edit_lesson_official_entry(membership, lesson) -> bool:
    """Return whether membership may edit formal documentation fields.

    Instructors are always scoped to their own lessons. Office roles without
    teaching permissions can edit formal entries only when the explicit edit
    permission is enabled.
    """

    if has_school_permission(membership, "canManageLessons"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return bool(
            lesson.instructor_id
            and lesson.instructor_id == membership.id
            and (
                has_school_permission(membership, "canEditLessonDocumentation")
                or has_school_permission(membership, "canSignLessonDocumentation")
            )
        )

    return bool(has_school_permission(membership, "canEditLessonDocumentation"))


def can_edit_lesson_teaching_note(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if has_school_permission(membership, "canEditTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canEditTeachingNotes")
        )
    )


def can_sign_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canSignLessonDocumentation")
        )
    )


def can_correct_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canCorrectLessonDocumentation"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def can_export_lesson_official_entry(membership, lesson=None) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canExportLessonDocumentation"):
        return False
    if lesson is not None and has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def can_view_lesson_documentation_audit_log(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canViewLessonDocumentationAuditLog"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def can_lock_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and has_school_permission(membership, "canSignLessonDocumentation")
    )
