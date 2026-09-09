"""QA-30: an office assigned to several branches chooses the branch in the form.

``resolve_membership_home_branch`` files what a member with more than one
branch creates in the school's default branch, which is often one that
member cannot see, so a learner enrolled from the panel vanished from the
office's list the moment it was saved, and a theory class likewise. The
owner's ruling of 2026-09-05: the form asks for the branch, required exactly
when the creator is assigned to more than one, refused when outside the
creator's reach, and unchanged for a member with exactly one branch.
"""

import pytest

from apps.schools.models import Branch, CourseEnrollment, SchoolCourseOffer, TheorySession
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db

DETAILS_URL = "/api/v1/schools/memberships/{uuid}/"
STUDENTS_URL = "/api/v1/schools/memberships/{uuid}/students/"
ENROLLMENTS_URL = "/api/v1/schools/memberships/{uuid}/students/enrollments/"
SESSIONS_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/"


def _school():
    school = create_school("OSK Trzy Oddzialy")
    default = ensure_default_branch(school)
    east = Branch.objects.create(school=school, name="Wschód")
    west = Branch.objects.create(school=school, name="Zachód")
    return school, default, east, west


def _office(school, branches, slug):
    membership = create_membership(
        create_user(f"choice-{slug}-{school.pk}@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.set(branches)
    return membership


def _enrollment_payload(school, **overrides):
    # One offer per category per school, so the offer is reused across calls.
    offer, _ = SchoolCourseOffer.objects.get_or_create(
        school=school, category=get_category("B"), defaults={"base_price": 4000}
    )
    return {
        "email": f"nowy-{CourseEnrollment.objects.count()}-{len(overrides)}@example.com",
        "firstName": "Nowa",
        "lastName": "Kursantka",
        "offerUuid": str(offer.uuid),
        "totalPrice": 4000,
        **overrides,
    }


def _session_payload(**overrides):
    return {
        "topic": "Znaki drogowe",
        "location": "Sala 2",
        "startsAt": "2026-10-05T16:00:00Z",
        "endsAt": "2026-10-05T18:00:00Z",
        **overrides,
    }


def test_an_office_of_two_branches_enrols_into_the_branch_it_names_and_sees_the_learner():
    school, _default, east, west = _school()
    office = _office(school, [east, west], "two")
    client = authenticated_client(office.user)

    created = client.post(
        ENROLLMENTS_URL.format(uuid=school.uuid),
        _enrollment_payload(school, branchUuid=str(west.uuid)),
        format="json",
    )

    assert created.status_code == 201
    enrollment = CourseEnrollment.objects.get(uuid=created.data["uuid"])
    assert enrollment.branch == west
    listed = client.get(STUDENTS_URL.format(uuid=school.uuid))
    assert str(enrollment.uuid) in {item["uuid"] for item in listed.data["items"]}


def test_an_office_of_two_branches_is_asked_for_the_branch_instead_of_being_filed_elsewhere():
    school, _default, east, west = _school()
    office = _office(school, [east, west], "asked")

    response = authenticated_client(office.user).post(
        ENROLLMENTS_URL.format(uuid=school.uuid), _enrollment_payload(school), format="json"
    )

    assert response.status_code == 400
    assert "branchUuid" in response.data
    assert not CourseEnrollment.objects.filter(school=school).exists()


def test_a_branch_outside_the_creator_s_reach_is_refused():
    school, default, east, west = _school()
    office = _office(school, [east, west], "reach")
    other_school = create_school("OSK Obca")
    foreign = Branch.objects.create(school=other_school, name="Obcy")

    for branch in (default, foreign):
        response = authenticated_client(office.user).post(
            ENROLLMENTS_URL.format(uuid=school.uuid),
            _enrollment_payload(school, branchUuid=str(branch.uuid)),
            format="json",
        )

        assert response.status_code == 400, branch.name
        assert "branchUuid" in response.data

    assert not CourseEnrollment.objects.filter(school=school).exists()


def test_a_branch_scoped_member_without_branches_is_not_filed_into_the_default_one():
    """A membership scoped to branches with none assigned reaches nothing: an
    empty branch set is "none", never "all". Falling back to the school's
    default branch handed such a member a branch outside its own scope, and
    with the class it created there, that branch's candidate list."""
    school, default, _east, _west = _school()
    office = _office(school, [], "no-branches")
    client = authenticated_client(office.user)

    implied = client.post(SESSIONS_URL.format(uuid=school.uuid), _session_payload(), format="json")
    named = client.post(
        SESSIONS_URL.format(uuid=school.uuid),
        _session_payload(branchUuid=str(default.uuid)),
        format="json",
    )
    enrolment = client.post(
        ENROLLMENTS_URL.format(uuid=school.uuid), _enrollment_payload(school), format="json"
    )

    assert implied.status_code == 400 and "branchUuid" in implied.data
    assert named.status_code == 400 and "branchUuid" in named.data
    assert enrolment.status_code == 400 and "branchUuid" in enrolment.data
    assert not TheorySession.objects.filter(school=school).exists()
    assert not CourseEnrollment.objects.filter(school=school).exists()


def test_an_office_of_one_branch_keeps_filing_there_without_being_asked():
    school, _default, east, _west = _school()
    office = _office(school, [east], "one")

    created = authenticated_client(office.user).post(
        ENROLLMENTS_URL.format(uuid=school.uuid), _enrollment_payload(school), format="json"
    )

    assert created.status_code == 201
    assert CourseEnrollment.objects.get(uuid=created.data["uuid"]).branch == east


def test_the_membership_payload_lists_the_choice_only_when_there_is_one():
    school, _default, east, west = _school()
    two = _office(school, [east, west], "payload-two")
    one = _office(school, [east], "payload-one")

    with_choice = authenticated_client(two.user).get(DETAILS_URL.format(uuid=school.uuid))
    without = authenticated_client(one.user).get(DETAILS_URL.format(uuid=school.uuid))

    assert [choice["name"] for choice in with_choice.data["branchChoices"]] == ["Wschód", "Zachód"]
    assert without.data["branchChoices"] == []


def test_a_theory_class_takes_the_named_branch_and_asks_when_there_is_a_choice():
    school, default, east, west = _school()
    office = _office(school, [east, west], "theory")
    client = authenticated_client(office.user)

    asked = client.post(SESSIONS_URL.format(uuid=school.uuid), _session_payload(), format="json")
    outside = client.post(
        SESSIONS_URL.format(uuid=school.uuid),
        _session_payload(branchUuid=str(default.uuid)),
        format="json",
    )
    created = client.post(
        SESSIONS_URL.format(uuid=school.uuid),
        _session_payload(branchUuid=str(west.uuid)),
        format="json",
    )

    assert asked.status_code == 400 and "branchUuid" in asked.data
    assert outside.status_code == 400 and "branchUuid" in outside.data
    assert created.status_code == 201
    assert TheorySession.objects.get(uuid=created.data["uuid"]).branch == west


def test_a_deactivated_branch_does_not_count_as_a_choice():
    """Deactivating a branch leaves the assignment in place; with one active
    branch left the office is not asked and the record files in that branch,
    never in the default one."""
    school, default, east, west = _school()
    office = _office(school, [east, west], "deactivated")
    Branch.objects.filter(pk=west.pk).update(is_active=False)

    created = authenticated_client(office.user).post(
        ENROLLMENTS_URL.format(uuid=school.uuid), _enrollment_payload(school), format="json"
    )

    assert created.status_code == 201
    assert CourseEnrollment.objects.get(uuid=created.data["uuid"]).branch == east
    details = authenticated_client(office.user).get(DETAILS_URL.format(uuid=school.uuid))
    assert details.data["branchChoices"] == []
    assert default != east
