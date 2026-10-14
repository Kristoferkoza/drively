"""One person, two schools, one profile (§ 8): the borrow ticks of one school never undo the other's hold."""

from datetime import date

import pytest
from rest_framework import status

from apps.schools.models import CandidateProfile, CandidateProfileStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

READINESS_URL = "/api/v1/schools/memberships/{school}/students/{course}/readiness/"
RELEASE_URL = "/api/v1/schools/memberships/{school}/candidate-profiles/{profile}/release/"


def _school_with_the_learner(name, student):
    school = create_school(name)
    manager = create_user(f"pkk-held-{school.uuid}@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    course = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    return (
        authenticated_client(manager),
        READINESS_URL.format(school=school.uuid, course=course.uuid),
        school,
    )


def _two_schools_one_profile():
    student = create_user("pkk-held-student@example.com")
    profile = CandidateProfile.objects.create(
        user=student, category="B", pkk_number="1234567890", status=CandidateProfileStatus.AVAILABLE
    )
    holder, holder_url, holder_school = _school_with_the_learner("OSK Trzyma", student)
    other, other_url, other_school = _school_with_the_learner("OSK Druga", student)
    assert holder.patch(holder_url, {"pkkDownloaded": True}, format="json").status_code == 200
    profile.refresh_from_db()
    assert profile.blocked_by_school == holder_school
    return profile, (holder, holder_url), (other, other_url, other_school)


@pytest.mark.parametrize(
    "ticks",
    [
        {"pkkDownloaded": False, "pkkReturned": False},
        {"pkkDownloaded": True, "pkkReturned": True},
    ],
    ids=["unticked", "ticked"],
)
def test_another_schools_checklist_save_leaves_the_hold_alone(ticks):
    profile, _holder, (other, other_url, _school) = _two_schools_one_profile()
    blocked_at = profile.blocked_at

    response = other.patch(other_url, {**ticks, "notes": "Zapis drugiej szkoły."}, format="json")

    assert response.status_code == 200
    assert response.data["notes"] == "Zapis drugiej szkoły."
    assert response.data["manual"]["pkkHeldByAnotherSchool"] is True
    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.BLOCKED
    assert profile.blocked_by_school.name == "OSK Trzyma"
    assert profile.blocked_at == blocked_at
    assert profile.released_at is None


def test_the_checklist_says_another_school_holds_the_profile_until_it_comes_back():
    _profile, (holder, holder_url), (other, other_url, _school) = _two_schools_one_profile()

    assert other.get(other_url).data["manual"]["pkkHeldByAnotherSchool"] is True
    assert holder.get(holder_url).data["manual"]["pkkHeldByAnotherSchool"] is False

    assert holder.patch(holder_url, {"pkkReturned": True}, format="json").status_code == 200

    assert other.get(other_url).data["manual"]["pkkHeldByAnotherSchool"] is False


def test_a_first_save_elsewhere_keeps_the_dates_of_a_finished_borrow():
    """The unlinked form showed both boxes empty, so its unticked boxes are silence."""
    profile, (holder, holder_url), (other, other_url, _school) = _two_schools_one_profile()
    assert holder.patch(holder_url, {"pkkReturned": True}, format="json").status_code == 200
    profile.refresh_from_db()
    blocked_at, released_at = profile.blocked_at, profile.released_at

    response = other.patch(
        other_url,
        {"pkkDownloaded": False, "pkkReturned": False, "notes": "Pierwszy zapis."},
        format="json",
    )

    assert response.status_code == 200
    profile.refresh_from_db()
    assert (profile.blocked_at, profile.released_at) == (blocked_at, released_at)
    assert released_at is not None


def test_another_school_cannot_release_the_hold():
    profile, _holder, (other, _url, other_school) = _two_schools_one_profile()

    response = other.post(RELEASE_URL.format(school=other_school.uuid, profile=profile.uuid))

    assert response.status_code == status.HTTP_409_CONFLICT
    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.BLOCKED
    assert profile.blocked_by_school.name == "OSK Trzyma"
