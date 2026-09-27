from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.dashboard.instructor_proposals import (
    get_pending_instructor_assignment_proposals,
)
from apps.schools.selectors.student_instructor_queue import (
    get_school_waiting_instructor_enrollments,
    get_school_waiting_queue_summary_counts,
)
from apps.schools.serializers.student_instructors import (
    SchoolStudentWaitingInstructorItemSerializer,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _waiting_enrollment(school, slug):
    return create_enrollment(
        user=create_user(f"proposal-rule-{slug}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=5),
    )


def _proposal(enrollment, instructor, created_by, *, expires_in):
    return InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        proposed_instructor=instructor,
        created_by=created_by,
        expires_at=timezone.now() + expires_in,
    )


def test_a_proposal_past_its_deadline_is_active_nowhere_before_the_sweep():
    """No view has swept it to EXPIRED yet, so each read has to check the deadline itself."""
    school = create_school("OSK Propozycja Po Terminie")
    manager = create_user("proposal-rule-manager@example.com")
    office = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        create_user("proposal-rule-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    stale = _waiting_enrollment(school, "stale")
    live = _waiting_enrollment(school, "live")
    stale_proposal = _proposal(stale, instructor, manager, expires_in=-timedelta(hours=1))
    live_proposal = _proposal(live, instructor, manager, expires_in=timedelta(days=2))

    queue = get_school_waiting_instructor_enrollments(office)
    serializer = SchoolStudentWaitingInstructorItemSerializer()
    inbox = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/"
    )

    assert serializer.get_activeProposal(queue.get(pk=stale.pk)) is None
    assert serializer.get_activeProposal(CourseEnrollment.objects.get(pk=stale.pk)) is None
    assert serializer.get_activeProposal(queue.get(pk=live.pk))["uuid"] == live_proposal.uuid
    assert get_school_waiting_queue_summary_counts(queue)["withActiveProposalCount"] == 1
    assert list(get_pending_instructor_assignment_proposals(office)) == [live_proposal]
    assert [
        item["subjectUuid"]
        for item in inbox.data["items"]
        if item["eventType"] == "INSTRUCTOR_PROPOSAL_PENDING"
    ] == [str(live_proposal.uuid)]
    stale_proposal.refresh_from_db()
    assert stale_proposal.status == InstructorAssignmentProposalStatus.PENDING
