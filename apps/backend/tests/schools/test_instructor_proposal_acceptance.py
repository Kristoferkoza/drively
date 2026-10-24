from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseInstructorAssignmentHistory,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.instructor_proposals import (
    cancel_instructor_assignment_proposal,
    respond_to_instructor_assignment_proposal,
)
from apps.schools.services.student_instructors import assign_course_instructor
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _course_with_proposal(slug, **proposed_fields):
    school = create_school(f"OSK Propozycja {slug}")
    manager = create_user(f"proposal-{slug}-manager@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    proposed_fields.setdefault("categories", ["B"])
    proposed = create_membership(
        create_user(f"proposal-{slug}-proposed@example.com"),
        school,
        proposed_fields.pop("permissions", INSTRUCTOR_WORK_PERMISSIONS),
        **proposed_fields,
    )
    other = create_membership(
        create_user(f"proposal-{slug}-other@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=create_user(f"proposal-{slug}-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 5),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed,
        created_by=manager,
        expires_at=timezone.now() + timedelta(days=3),
    )
    return manager, other, enrollment, proposal


def _answer(enrollment, proposal, *, accepted):
    return authenticated_client(enrollment.user).patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/instructor-proposals/{proposal.uuid}/response/",
        {"accepted": accepted},
        format="json",
    )


def _assign(manager, enrollment, instructor, note=""):
    return authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{enrollment.school.uuid}/students/{enrollment.uuid}/instructor/",
        {"instructorUuid": str(instructor.user.uuid), "note": note},
        format="json",
    )


def test_a_direct_assignment_cancels_the_pending_proposal():
    manager, other, enrollment, proposal = _course_with_proposal("direct")

    assert _assign(manager, enrollment, other).status_code == 200

    proposal.refresh_from_db()
    assert proposal.status == InstructorAssignmentProposalStatus.CANCELLED
    assert CourseInstructorAssignmentHistory.objects.filter(
        enrollment=enrollment,
        action="PROPOSAL_CANCELLED",
        changed_by=manager,
        note="Biuro przypisało instruktora bezpośrednio.",
    ).exists()
    # The learner's late yes no longer overwrites the office's decision.
    answered = _answer(enrollment, proposal, accepted=True)
    assert answered.status_code == 400
    assert "proposal_already_closed" in str(answered.data["codes"])
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == other


def test_an_answer_rereads_the_proposal_it_was_handed_under_the_lock():
    manager, _, enrollment, proposal = _course_with_proposal("stale")
    stale = InstructorAssignmentProposal.objects.get(pk=proposal.pk)
    cancel_instructor_assignment_proposal(proposal, cancelled_by=manager)

    with pytest.raises(ValidationError) as refusal:
        respond_to_instructor_assignment_proposal(stale, accepted=True)

    assert refusal.value.get_codes() == {"status": "proposal_already_closed"}
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor is None


def test_saving_only_the_note_keeps_the_pending_proposal():
    manager, other, enrollment, proposal = _course_with_proposal("note")
    assign_course_instructor(enrollment, instructor=other, changed_by=manager)
    proposal.previous_assigned_instructor = other
    proposal.save(update_fields=["previous_assigned_instructor"])

    assert _assign(manager, enrollment, other, note="Jazdy po południu.").status_code == 200

    proposal.refresh_from_db()
    assert proposal.status == InstructorAssignmentProposalStatus.PENDING


def test_accepting_a_proposal_the_assignment_moved_past_is_refused():
    manager, other, enrollment, proposal = _course_with_proposal("moved")
    # Seated by a path other than the panel, so no cancellation ran.
    assign_course_instructor(enrollment, instructor=other, changed_by=manager)

    answered = _answer(enrollment, proposal, accepted=True)

    assert answered.status_code == 400
    assert "proposal_superseded" in str(answered.data["codes"])
    proposal.refresh_from_db()
    enrollment.refresh_from_db()
    assert proposal.status == InstructorAssignmentProposalStatus.PENDING
    assert enrollment.assigned_instructor == other


@pytest.mark.parametrize(
    "proposed_fields",
    [
        {"status": SchoolStaffMembershipStatus.SUSPENDED},
        {"permissions": {**INSTRUCTOR_WORK_PERMISSIONS, "canTeachLessons": False}},
        {"categories": ["C"]},
    ],
    ids=["suspended", "no-longer-teaching", "other-category"],
)
def test_accepting_an_instructor_who_can_no_longer_take_the_course_is_refused(proposed_fields):
    _, _, enrollment, proposal = _course_with_proposal("unfit", **proposed_fields)

    answered = _answer(enrollment, proposal, accepted=True)

    assert answered.status_code == 400
    assert "proposed_instructor_unavailable" in str(answered.data["codes"])
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor is None
    # Declining stays open, so the learner is not stuck with a proposal nobody can accept.
    assert _answer(enrollment, proposal, accepted=False).status_code == 200
    proposal.refresh_from_db()
    assert proposal.status == InstructorAssignmentProposalStatus.DECLINED
