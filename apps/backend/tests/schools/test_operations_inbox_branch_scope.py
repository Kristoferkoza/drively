"""The operations inbox and the hub's proposal card narrow to the reader's scope: a branch
office never sees another branch's lesson to settle, upcoming exam or instructor proposal.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    OperationsInboxEventType,
    SchoolStaffDataScope,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from apps.schools.selectors.dashboard.instructor_proposals import (
    get_pending_instructor_assignment_proposals,
)
from apps.schools.selectors.operations_inbox import count_school_operations_inbox
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

LESSON = OperationsInboxEventType.LESSON_REQUIRES_SETTLEMENT
EXAM = OperationsInboxEventType.EXAM_UPCOMING
PROPOSAL = OperationsInboxEventType.INSTRUCTOR_PROPOSAL_PENDING


def _two_branch_school():
    school = create_school("OSK Skrzynka Dwa Oddzialy")
    now = timezone.now()
    manager = create_membership(
        create_user("inbox-scope-manager@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    cases = {}
    for key, name in (("A", "Mokotów"), ("B", "Praga")):
        branch = Branch.objects.create(school=school, name=name)
        instructor = create_membership(
            create_user(f"inbox-scope-instructor-{key}@example.com"),
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
            data_scope=SchoolStaffDataScope.BRANCHES,
        )
        instructor.branches.set([branch])
        enrollment = create_enrollment(
            user=create_user(f"inbox-scope-student-{key}@example.com"),
            school=school,
            branch=branch,
            assigned_instructor=instructor,
            started_at=date(2026, 1, 10),
        )
        lesson = create_driving_lesson(
            enrollment=enrollment,
            school=school,
            branch=branch,
            instructor=instructor,
            category=get_category("B"),
            starts_at=now - timedelta(hours=3),
            ends_at=now - timedelta(hours=1),
        )
        exam = CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.SCHEDULED,
            scheduled_at=now + timedelta(days=3),
        )
        proposal = InstructorAssignmentProposal.objects.create(
            enrollment=create_enrollment(
                user=create_user(f"inbox-scope-proposal-{key}@example.com"),
                school=school,
                branch=branch,
                started_at=date(2026, 1, 10),
            ),
            school=school,
            proposed_instructor=instructor,
            created_by=manager.user,
            status=InstructorAssignmentProposalStatus.PENDING,
            expires_at=now + timedelta(days=2),
        )
        cases[key] = {
            "branch": branch,
            "instructor": instructor,
            LESSON: str(lesson.uuid),
            EXAM: str(exam.uuid),
            PROPOSAL: str(proposal.uuid),
        }
    return school, manager, cases


def _branch_office(school, branch):
    office = create_membership(
        create_user("inbox-scope-office@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.set([branch])
    return office


def _inbox(membership, school):
    response = authenticated_client(membership.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/"
    )
    assert response.status_code == 200
    return response.data


def _subjects(inbox, event_type):
    return {str(item["subjectUuid"]) for item in inbox["items"] if item["eventType"] == event_type}


@pytest.mark.parametrize("event_type", [LESSON, EXAM, PROPOSAL], ids=["lesson", "exam", "proposal"])
def test_a_branch_office_sees_only_its_branch_items_while_the_school_sees_both(event_type):
    school, manager, cases = _two_branch_school()
    office = _branch_office(school, cases["A"]["branch"])

    assert _subjects(_inbox(office, school), event_type) == {cases["A"][event_type]}
    assert _subjects(_inbox(manager, school), event_type) == {
        cases["A"][event_type],
        cases["B"][event_type],
    }


def test_an_own_scope_instructor_sees_only_their_own_lessons_to_settle_and_exams():
    school, _manager, cases = _two_branch_school()
    instructor = cases["A"]["instructor"]
    instructor.permissions = {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True}
    instructor.data_scope = SchoolStaffDataScope.OWN
    instructor.save(update_fields=["permissions", "data_scope"])
    instructor.branches.clear()

    inbox = _inbox(instructor, school)

    assert _subjects(inbox, LESSON) == {cases["A"][LESSON]}
    assert _subjects(inbox, EXAM) == {cases["A"][EXAM]}


def test_the_hub_proposal_card_lists_only_the_branch_offices_candidates():
    school, manager, cases = _two_branch_school()
    office = _branch_office(school, cases["A"]["branch"])

    def proposals(membership):
        return {
            str(proposal.uuid)
            for proposal in get_pending_instructor_assignment_proposals(membership)
        }

    assert proposals(office) == {cases["A"][PROPOSAL]}
    assert proposals(manager) == {cases["A"][PROPOSAL], cases["B"][PROPOSAL]}


def test_branch_office_inbox_counts_exclude_other_branch_items():
    school, _manager, cases = _two_branch_school()
    office = _branch_office(school, cases["A"]["branch"])

    inbox = _inbox(office, school)

    by_type = {entry["eventType"]: entry["count"] for entry in inbox["counts"]["byType"]}
    assert [by_type[event_type] for event_type in (LESSON, EXAM, PROPOSAL)] == [1, 1, 1]
    assert not {str(item["subjectUuid"]) for item in inbox["items"]} & {
        cases["B"][event_type] for event_type in (LESSON, EXAM, PROPOSAL)
    }
    assert inbox["counts"]["total"] == len(inbox["items"])
    assert count_school_operations_inbox(office)["operationsInboxCount"] == len(inbox["items"])
