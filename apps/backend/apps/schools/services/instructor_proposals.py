"""Instructor assignment proposal workflow for enrolled students."""

from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.db_scope import set_current_user

from ..models import (
    CourseEnrollment,
    CourseInstructorAssignmentHistoryAction,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
)
from ..selectors.staff import get_school_teaching_instructors
from .instructor_notifications import (
    notify_school_about_instructor_proposal_response,
    notify_student_about_instructor_proposal,
)
from .student_instructors import assign_course_instructor, create_assignment_history_entry

DEFAULT_PROPOSAL_VALID_DAYS = 7
HISTORY_NOTE_MAX_LENGTH = 255


def get_history_note(value: str) -> str:
    return value[:HISTORY_NOTE_MAX_LENGTH]


def get_pending_instructor_proposals(enrollment):
    return InstructorAssignmentProposal.objects.filter(
        enrollment=enrollment,
        status=InstructorAssignmentProposalStatus.PENDING,
    )


def get_expired_pending_instructor_proposals(**filters):
    return (
        InstructorAssignmentProposal.objects.select_related(
            "enrollment",
            "enrollment__school",
            "previous_assigned_instructor",
            "proposed_instructor",
        )
        .filter(
            status=InstructorAssignmentProposalStatus.PENDING,
            expires_at__lte=timezone.now(),
            **filters,
        )
        .order_by("expires_at", "id")
    )


def _assert_pending(proposal):
    if proposal.status != InstructorAssignmentProposalStatus.PENDING:
        raise ValidationError(
            {"status": "Tę propozycję już zamknięto."}, code="proposal_already_closed"
        )


def _lock_pending_proposal(proposal):
    # The course row first, the lock a direct assignment and course closure take, so an answer,
    # a cancellation and an assignment of one course run one after another on fresh rows.
    proposal.enrollment = CourseEnrollment.objects.select_for_update(of=("self",)).get(
        pk=proposal.enrollment_id
    )
    proposal.status = (
        InstructorAssignmentProposal.objects.select_for_update(of=("self",))
        .only("status")
        .get(pk=proposal.pk)
        .status
    )
    _assert_pending(proposal)


def _assert_proposal_still_applies(proposal):
    enrollment = proposal.enrollment
    # The learner agrees to a change from the assignment the proposal was sent against;
    # a different one since then is a school decision their answer must not undo.
    if enrollment.assigned_instructor_id != proposal.previous_assigned_instructor_id:
        raise ValidationError(
            {
                "status": "Szkoła zmieniła już przypisanie instruktora, ta propozycja jest nieaktualna."
            },
            code="proposal_superseded",
        )
    instructor = (
        get_school_teaching_instructors(enrollment.school)
        .filter(pk=proposal.proposed_instructor_id)
        .first()
    )
    if instructor is None or enrollment.category not in (instructor.categories or []):
        raise ValidationError(
            {"status": "Proponowany instruktor nie może już prowadzić Twojego kursu."},
            code="proposed_instructor_unavailable",
        )
    proposal.proposed_instructor = instructor


def _close_proposal(proposal, *, status, action, note, changed_by=None):
    proposal.status = status
    proposal.response_note = note
    proposal.responded_at = timezone.now()
    proposal.save(update_fields=["status", "response_note", "responded_at", "updated_at"])
    create_assignment_history_entry(
        proposal.enrollment,
        previous_instructor=proposal.previous_assigned_instructor,
        instructor=proposal.proposed_instructor,
        changed_by=changed_by,
        action=action,
        note=get_history_note(note),
    )


def expire_instructor_assignment_proposal(proposal):
    if proposal.status != InstructorAssignmentProposalStatus.PENDING:
        return proposal
    if proposal.expires_at > timezone.now():
        return proposal

    with transaction.atomic():
        _close_proposal(
            proposal,
            status=InstructorAssignmentProposalStatus.EXPIRED,
            action=CourseInstructorAssignmentHistoryAction.PROPOSAL_EXPIRED,
            note="Propozycja wygasła automatycznie po upływie terminu.",
        )
    return proposal


def expire_pending_instructor_assignment_proposals(**filters):
    expired_count = 0
    for proposal in get_expired_pending_instructor_proposals(**filters):
        expire_instructor_assignment_proposal(proposal)
        expired_count += 1
    return expired_count


def expire_user_instructor_assignment_proposals(user):
    # The sweep reads a scoped table before any view declares one, and an
    # undeclared scope sweeps nothing, leaving the stale proposal PENDING. The
    # declaration lives here because this function knows whose proposals these are.
    set_current_user(user.pk)
    return expire_pending_instructor_assignment_proposals(enrollment__user=user)


def expire_school_instructor_assignment_proposals(school):
    return expire_pending_instructor_assignment_proposals(school=school)


def get_default_proposal_expiration():
    return timezone.now() + timedelta(days=DEFAULT_PROPOSAL_VALID_DAYS)


def validate_proposed_instructor(enrollment, instructor):
    expire_pending_instructor_assignment_proposals(enrollment=enrollment)

    if instructor is None:
        raise ValidationError(
            {"instructorUuid": "Wybierz instruktora do propozycji."}, code="instructor_required"
        )
    if enrollment.assigned_instructor_id == instructor.id:
        raise ValidationError(
            {"instructorUuid": "Ten instruktor jest już przypisany do kursanta."},
            code="instructor_already_assigned",
        )
    if get_pending_instructor_proposals(enrollment).exists():
        raise ValidationError(
            "Kursant ma już aktywną propozycję instruktora. Najpierw anuluj obecną propozycję.",
            code="proposal_already_pending",
        )


def create_instructor_assignment_proposal(
    enrollment,
    *,
    proposed_instructor,
    reason: str,
    message: str = "",
    expires_at=None,
    created_by=None,
):
    validate_proposed_instructor(enrollment, proposed_instructor)
    normalized_message = message.strip()
    normalized_reason = reason or InstructorAssignmentProposalReason.LONG_WAIT
    expiration = expires_at or get_default_proposal_expiration()
    if expiration <= timezone.now():
        raise ValidationError(
            {"expiresAt": "Termin ważności musi być w przyszłości."}, code="expires_at_in_past"
        )

    with transaction.atomic():
        proposal = InstructorAssignmentProposal.objects.create(
            enrollment=enrollment,
            school=enrollment.school,
            proposed_instructor=proposed_instructor,
            previous_preferred_instructor=enrollment.preferred_instructor,
            previous_assigned_instructor=enrollment.assigned_instructor,
            created_by=created_by,
            reason=normalized_reason,
            message=normalized_message,
            expires_at=expiration,
        )
        create_assignment_history_entry(
            enrollment,
            previous_instructor=enrollment.assigned_instructor,
            instructor=proposed_instructor,
            changed_by=created_by,
            action=CourseInstructorAssignmentHistoryAction.PROPOSAL_SENT,
            note=get_history_note(normalized_message),
        )
        notify_student_about_instructor_proposal(proposal)
    return proposal


def cancel_instructor_assignment_proposal(proposal, *, cancelled_by=None, note: str = ""):
    normalized_note = note.strip()
    with transaction.atomic():
        _lock_pending_proposal(proposal)
        _close_proposal(
            proposal,
            status=InstructorAssignmentProposalStatus.CANCELLED,
            action=CourseInstructorAssignmentHistoryAction.PROPOSAL_CANCELLED,
            note=normalized_note,
            changed_by=cancelled_by,
        )
    return proposal


def cancel_superseded_instructor_proposals(enrollment, *, cancelled_by=None):
    # Run after a direct assignment: a proposal sent against the assignment it replaced would
    # otherwise let the learner's yes overwrite the office's newer decision.
    superseded = get_pending_instructor_proposals(enrollment).exclude(
        previous_assigned_instructor=enrollment.assigned_instructor
    )
    for proposal in superseded:
        cancel_instructor_assignment_proposal(
            proposal,
            cancelled_by=cancelled_by,
            note="Biuro przypisało instruktora bezpośrednio.",
        )


def respond_to_instructor_assignment_proposal(
    proposal,
    *,
    accepted: bool,
    response_note: str = "",
    responded_by=None,
):
    _assert_pending(proposal)
    if proposal.expires_at <= timezone.now():
        expire_instructor_assignment_proposal(proposal)
        raise ValidationError({"status": "Propozycja wygasła."}, code="proposal_expired")

    normalized_note = response_note.strip()
    with transaction.atomic():
        _lock_pending_proposal(proposal)
        if accepted:
            _assert_proposal_still_applies(proposal)
        _close_proposal(
            proposal,
            status=(
                InstructorAssignmentProposalStatus.ACCEPTED
                if accepted
                else InstructorAssignmentProposalStatus.DECLINED
            ),
            action=(
                CourseInstructorAssignmentHistoryAction.PROPOSAL_ACCEPTED
                if accepted
                else CourseInstructorAssignmentHistoryAction.PROPOSAL_DECLINED
            ),
            note=normalized_note,
            changed_by=responded_by,
        )
        notify_school_about_instructor_proposal_response(
            proposal,
            accepted=accepted,
            response_note=normalized_note,
        )
        if accepted:
            assign_course_instructor(
                proposal.enrollment,
                instructor=proposal.proposed_instructor,
                note="Kursant zaakceptował propozycję alternatywnego instruktora.",
                changed_by=responded_by,
                # The proposal exists precisely because this instructor differs
                # from the learner's pick, and they have just agreed to it, so
                # the assignment guard must not ask the school for a reason.
                learner_consented=True,
            )
    return proposal
