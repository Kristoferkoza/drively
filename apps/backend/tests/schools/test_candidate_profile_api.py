"""What a learner can do with their own candidate profile.

The profile exists before any school does: § 5 ust. 2 has the office issuing it
on the candidate's own application, so the endpoints here work with no
enrolment at all. That is also what makes it possible to record a number the
candidate already holds.
"""

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from apps.schools.models import CandidateProfile, CandidateProfileStatus
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user

LIST_URL = "/api/v1/schools/my-candidate-profiles/"
DETAIL_URL = "/api/v1/schools/my-candidate-profiles/{category}/"


def _client(user):
    return authenticated_client(user)


@pytest.mark.django_db
def test_a_learner_reads_only_their_own_profiles():
    mine = create_user("pkk-api-mine@example.com")
    theirs = create_user("pkk-api-theirs@example.com")
    CandidateProfile.objects.create(user=mine, category="B", pkk_number="1111111111")
    CandidateProfile.objects.create(user=theirs, category="B", pkk_number="2222222222")

    response = _client(mine).get(LIST_URL)

    assert response.status_code == status.HTTP_200_OK
    assert [row["category"] for row in response.data] == ["B"]
    assert response.data[0]["pkkNumber"] == "1111111111"


@pytest.mark.django_db
def test_declaring_a_number_creates_the_profile_without_any_course():
    user = create_user("pkk-api-declare@example.com")

    response = _client(user).put(
        DETAIL_URL.format(category="B"), {"pkkNumber": "1234567890"}, format="json"
    )

    assert response.status_code == status.HTTP_200_OK
    profile = CandidateProfile.objects.get(user=user, category="B")
    assert profile.pkk_number == "1234567890"
    assert profile.status == CandidateProfileStatus.AVAILABLE


@pytest.mark.django_db
def test_a_second_category_gets_its_own_profile():
    """A1 and B are two profiles, which is the whole point of the model."""
    user = create_user("pkk-api-two@example.com")
    client = _client(user)

    client.put(DETAIL_URL.format(category="A1"), {"pkkNumber": "1111111111"}, format="json")
    client.put(DETAIL_URL.format(category="B"), {"pkkNumber": "2222222222"}, format="json")

    numbers = set(CandidateProfile.objects.filter(user=user).values_list("pkk_number", flat=True))
    assert numbers == {"1111111111", "2222222222"}


@pytest.mark.django_db
def test_a_blocked_profile_still_accepts_a_correction():
    """Fixing a typo must not take the profile away from the school holding it."""
    user = create_user("pkk-api-correct@example.com")
    CandidateProfile.objects.create(
        user=user,
        category="B",
        pkk_number="1111111111",
        status=CandidateProfileStatus.BLOCKED,
    )

    response = _client(user).put(
        DETAIL_URL.format(category="B"), {"pkkNumber": "9999999999"}, format="json"
    )

    assert response.status_code == status.HTTP_200_OK
    profile = CandidateProfile.objects.get(user=user, category="B")
    assert profile.pkk_number == "9999999999"
    assert profile.status == CandidateProfileStatus.BLOCKED


@pytest.mark.django_db
def test_an_archived_profile_does_not_block_a_new_one():
    """A closed case is history, not a wall.

    Someone who passed B and later applies again for that category (a restored
    entitlement, § 9 ust. 1 pkt 8) gets a new profile. The old one keeps its
    number and its archived state.
    """
    user = create_user("pkk-api-archived@example.com")
    old = CandidateProfile.objects.create(
        user=user,
        category="B",
        pkk_number="1111111111",
        status=CandidateProfileStatus.ARCHIVED,
    )

    response = _client(user).put(
        DETAIL_URL.format(category="B"), {"pkkNumber": "9999999999"}, format="json"
    )

    assert response.status_code == status.HTTP_200_OK
    old.refresh_from_db()
    assert old.pkk_number == "1111111111"
    assert old.status == CandidateProfileStatus.ARCHIVED
    assert CandidateProfile.objects.filter(user=user, category="B").count() == 2


@pytest.mark.django_db
def test_an_anonymous_caller_is_refused():
    response = APIClient().get(LIST_URL)

    assert response.status_code in (
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
    )
