from __future__ import annotations

from django.utils import timezone

from ..capabilities import can_manage_student_assignments, has_capability
from ..models import (
    InstructorAssignmentProposal,
    LessonDocumentationReminderLevel,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    OperationsInboxBucket,
    OperationsInboxEventType,
)
from ..services.lesson_documentation.access import (
    apply_outstanding_documentation_scope,
    can_correct_lesson_official_entry,
)
from .lesson_documentation import (
    entry_due_level,
    entry_reminder_due_at,
    outstanding_official_entries,
)
from .operations_inbox_items import (
    _build_item,
    _current_week_end,
    _date_to_due_at,
    _owner,
    _person,
    bucket_for_due_at,
    handling_due_at,
)
from .student_instructor_queue import active_instructor_proposal_q


def _documentation_entry_item(entry, *, event_type, title, now):
    due_at = entry_reminder_due_at(entry)
    level = entry_due_level(entry, now=now)
    if level == LessonDocumentationReminderLevel.MANAGER_ESCALATION:
        bucket, urgent = OperationsInboxBucket.OVERDUE, True
    # A card waiting for the learner is still the office's to chase today.
    elif level in (
        LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
        LessonDocumentationReminderLevel.STUDENT_SIGNATURE,
    ):
        bucket, urgent = OperationsInboxBucket.TODAY, True
    else:
        in_week = timezone.localdate(due_at) <= _current_week_end(now)
        bucket = OperationsInboxBucket.THIS_WEEK if in_week else OperationsInboxBucket.LATER
        urgent = False

    instructor_membership = entry.lesson.instructor if entry.lesson_id else None
    student_user = entry.enrollment.user if entry.enrollment_id else None
    return _build_item(
        event_type=event_type,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        state_since=entry.ended_at,
        title=title,
        subject_type="lesson_official_entry",
        subject_uuid=entry.uuid,
        student=_person(student_user),
        instructor=_person(instructor_membership.user) if instructor_membership else None,
        owner=_owner(instructor_membership),
        lesson_uuid=entry.lesson.uuid if entry.lesson_id else None,
    )


def _has_documentation_permission(membership):
    return has_capability(membership, "action:view_lesson_documentation")


def _outstanding_entries_for(membership, *, status, now):
    queryset = (
        outstanding_official_entries(now=now)
        .filter(school=membership.school, status=status)
        .select_related("lesson__instructor__user", "enrollment__user")
    )
    # Same instructor scope as the outstanding list: a teach-only member
    # sees only their own lessons' documentation items, not the whole school's PII.
    return apply_outstanding_documentation_scope(queryset, membership)


def _lesson_documentation_missing_items(membership, *, now):
    entries = _outstanding_entries_for(membership, status=LessonOfficialEntryStatus.DRAFT, now=now)
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING,
            title="Brak dokumentacji jazdy",
            now=now,
        )
        for entry in entries
    ]


def _lesson_signature_missing_items(membership, *, now):
    entries = _outstanding_entries_for(
        membership, status=LessonOfficialEntryStatus.COMPLETED, now=now
    )
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_SIGNATURE_MISSING,
            title="Brak podpisu dokumentacji",
            now=now,
        )
        for entry in entries
    ]


def _lesson_amendment_pending_item(amendment, *, now):
    lesson = amendment.lesson
    due_at = handling_due_at(
        OperationsInboxEventType.LESSON_AMENDMENT_PENDING, amendment.created_at
    )
    bucket, urgent = bucket_for_due_at(due_at, now=now)
    return _build_item(
        event_type=OperationsInboxEventType.LESSON_AMENDMENT_PENDING,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        state_since=amendment.created_at,
        title=f"Korekta wpisu do rozpatrzenia: {amendment.field_label}",
        enrollment_uuid=lesson.enrollment.uuid if lesson.enrollment_id else None,
        subject_type="driving_lesson",
        subject_uuid=lesson.uuid,
        student=_person(lesson.enrollment.user) if lesson.enrollment_id else None,
        instructor=_person(lesson.instructor.user) if lesson.instructor_id else None,
        owner=_owner(lesson.instructor),
    )


def _lesson_amendment_pending_items(membership, *, now):
    amendments = (
        LessonEntryAmendment.objects.filter(
            school=membership.school,
            status=LessonEntryAmendmentStatus.PENDING,
        )
        .select_related("lesson__enrollment__user", "lesson__instructor__user")
        .order_by("created_at", "id")
    )
    # Only the people who may decide it: the same predicate the approve and
    # reject endpoints ask, branch and own-lesson scope included.
    return [
        _lesson_amendment_pending_item(amendment, now=now)
        for amendment in amendments
        if can_correct_lesson_official_entry(membership, amendment.lesson)
    ]


def _has_instructor_proposal_permission(membership):
    return can_manage_student_assignments(membership)


def _instructor_proposal_item(proposal, *, now):
    bucket, urgent = bucket_for_due_at(proposal.expires_at, now=now)
    return _build_item(
        event_type=OperationsInboxEventType.INSTRUCTOR_PROPOSAL_PENDING,
        bucket=bucket,
        urgent=urgent,
        due_at=proposal.expires_at,
        state_since=proposal.created_at,
        title="Propozycja instruktora bez odpowiedzi",
        enrollment_uuid=proposal.enrollment.uuid,
        subject_type="instructor_assignment_proposal",
        subject_uuid=proposal.uuid,
        student=_person(proposal.enrollment.user),
        instructor=_person(proposal.proposed_instructor.user),
        owner=_owner(proposal.proposed_instructor),
    )


def _instructor_proposal_pending_items(membership, *, now):
    from .students import get_scoped_enrollment_ids

    proposals = (
        InstructorAssignmentProposal.objects.filter(
            active_instructor_proposal_q(now),
            school=membership.school,
            enrollment__in=get_scoped_enrollment_ids(membership),
        )
        .select_related("enrollment__user", "proposed_instructor__user")
        .order_by("expires_at", "created_at", "id")
    )
    return [_instructor_proposal_item(proposal, now=now) for proposal in proposals]


def _student_waiting_for_instructor_item(enrollment, *, now):
    """A student who started training and still has nobody teaching them; the clock runs from the start."""
    started_at = enrollment.started_at
    # Local midnight, like the other date-built moments, so the start day never lies ahead of a local clock.
    state_since = _date_to_due_at(started_at) if started_at else None
    due_at = handling_due_at(OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR, state_since)
    if due_at is None:
        bucket, urgent = OperationsInboxBucket.LATER, False
    else:
        bucket, urgent = bucket_for_due_at(due_at, now=now)

    preferred = enrollment.preferred_instructor
    return _build_item(
        event_type=OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        due_date_only=True,
        state_since=state_since,
        title="Kursant czeka na instruktora",
        subject_type="course_enrollment",
        subject_uuid=enrollment.uuid,
        student=_person(enrollment.user),
        # The preferred instructor is who the student asked for, not who teaches
        # them, naming them here is what makes the row actionable in one step.
        instructor=_person(preferred.user) if preferred else None,
        owner=None,
    )


def _student_waiting_for_instructor_items(membership, *, now):
    from .student_instructor_queue import get_school_waiting_instructor_enrollments

    enrollments = get_school_waiting_instructor_enrollments(membership).select_related(
        "user", "preferred_instructor__user"
    )
    return [_student_waiting_for_instructor_item(enrollment, now=now) for enrollment in enrollments]


def _student_without_first_lesson_item(enrollment, *, now):
    """An assigned student whose practice has not started yet.

    The clock runs from the assignment, because before that the other row covers it.
    """
    assigned_at = enrollment.assigned_instructor_at
    due_at = handling_due_at(OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON, assigned_at)
    bucket, urgent = (
        bucket_for_due_at(due_at, now=now) if due_at else (OperationsInboxBucket.LATER, False)
    )
    instructor = enrollment.assigned_instructor
    return _build_item(
        event_type=OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        state_since=assigned_at,
        title="Kurs bez pierwszej jazdy",
        subject_type="course_enrollment",
        subject_uuid=enrollment.uuid,
        student=_person(enrollment.user),
        instructor=_person(instructor.user) if instructor else None,
        owner=_owner(instructor),
    )


def _student_without_first_lesson_items(membership, *, now):
    # The selector already carries the capability rule for this view, so the
    # provider gate above stays coarse on purpose: one copy of the policy.
    from .dashboard.students import get_enrollments_without_first_lesson

    enrollments = (
        get_enrollments_without_first_lesson(membership)
        .select_related("user", "assigned_instructor__user")
        .order_by("assigned_instructor_at", "started_at", "id")
    )
    return [_student_without_first_lesson_item(enrollment, now=now) for enrollment in enrollments]


def _has_school_lesson_permission(membership):
    return has_capability(membership, "lessons:view")


def _lesson_requires_settlement_item(lesson, *, now):
    bucket, urgent = bucket_for_due_at(lesson.ends_at, now=now)
    student_user = lesson.enrollment.user if lesson.enrollment_id else None
    instructor_membership = lesson.instructor
    return _build_item(
        event_type=OperationsInboxEventType.LESSON_REQUIRES_SETTLEMENT,
        bucket=bucket,
        urgent=urgent,
        due_at=lesson.ends_at,
        state_since=lesson.ends_at,
        title="Jazda do potwierdzenia",
        subject_type="driving_lesson",
        subject_uuid=lesson.uuid,
        student=_person(student_user),
        instructor=_person(instructor_membership.user) if instructor_membership else None,
        owner=_owner(instructor_membership),
    )


def _lesson_requires_settlement_items(membership, *, now):
    from .dashboard.lessons import get_school_pending_lesson_completions

    # The "Jazdy do potwierdzenia" list's own scope, so the inbox never names a lesson that list hides.
    lessons = get_school_pending_lesson_completions(membership, now=now).order_by("ends_at", "id")
    return [_lesson_requires_settlement_item(lesson, now=now) for lesson in lessons]
