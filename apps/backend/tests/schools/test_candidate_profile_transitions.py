"""The borrow-and-release cycle of a candidate profile (§ 8).

One training centre blocks the profile, the candidate can have it released,
and a passed exam ends its life. These tests pin the rules a caller must not
be able to break: a second school cannot take a profile that is already held,
and an archived profile refuses every further move.
"""

import pytest

from apps.schools.models import CandidateProfile, CandidateProfileStatus
from apps.schools.services.candidate_profile import (
    CandidateProfileTransitionError,
    archive,
    assign_number,
    block_for_school,
    release,
)
from tests.helpers.schools import create_school, create_user


def _available_profile(email: str) -> CandidateProfile:
    return CandidateProfile.objects.create(
        user=create_user(email),
        category="B",
        pkk_number="1234567890",
        status=CandidateProfileStatus.AVAILABLE,
    )


@pytest.mark.django_db
def test_assigning_a_number_makes_the_profile_available():
    profile = CandidateProfile.objects.create(
        user=create_user("pkk-assign@example.com"), category="B"
    )

    assign_number(profile, number="1234567890", issued_at=None)

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE
    assert profile.pkk_number == "1234567890"


@pytest.mark.django_db
def test_a_school_blocking_a_free_profile_takes_it():
    school = create_school("OSK Pierwsza")
    profile = _available_profile("pkk-block@example.com")

    block_for_school(profile, school=school)

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.BLOCKED
    assert profile.blocked_by_school == school
    assert profile.blocked_at is not None


@pytest.mark.django_db
def test_a_second_school_cannot_take_a_blocked_profile():
    first = create_school("OSK Pierwsza")
    second = create_school("OSK Druga")
    profile = _available_profile("pkk-contested@example.com")
    block_for_school(profile, school=first)

    with pytest.raises(CandidateProfileTransitionError):
        block_for_school(profile, school=second)

    profile.refresh_from_db()
    assert profile.blocked_by_school == first


@pytest.mark.django_db
def test_releasing_frees_the_profile_for_the_next_school():
    profile = _available_profile("pkk-release@example.com")
    block_for_school(profile, school=create_school("OSK Pierwsza"))

    release(profile)

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE
    assert profile.blocked_by_school is None
    assert profile.released_at is not None


@pytest.mark.django_db
def test_a_profile_still_waiting_for_its_number_can_be_collected():
    """The paper travels on its own schedule (L26-FRM-03).

    A school collects the profile from the starostwo whether or not the number
    has reached us yet, so waiting for a number is not a reason to refuse.
    """
    profile = CandidateProfile.objects.create(
        user=create_user("pkk-awaiting-block@example.com"), category="B"
    )

    block_for_school(profile, school=create_school("OSK Pierwsza"))

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.BLOCKED


@pytest.mark.django_db
def test_an_archived_profile_refuses_every_further_move():
    profile = _available_profile("pkk-archived-move@example.com")
    archive(profile)

    with pytest.raises(CandidateProfileTransitionError):
        block_for_school(profile, school=create_school("OSK Pierwsza"))
