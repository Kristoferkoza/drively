"""What a learner can do with their own candidate profile: read it.

The profile exists before any school does: § 5 ust. 2 has the office issuing it
on the candidate's own application, so the list works with no enrolment at all.
The number itself is recorded by the school.
"""

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from apps.schools.models import CandidateProfile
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
def test_a_learner_cannot_record_or_correct_a_pkk_number():
    """The school records the number on the PKK document it received."""
    user = create_user("pkk-api-write@example.com")
    profile = CandidateProfile.objects.create(user=user, category="B", pkk_number="1111111111")
    client = _client(user)

    correction = client.put(
        DETAIL_URL.format(category="B"), {"pkkNumber": "2222222222"}, format="json"
    )
    declaration = client.put(
        DETAIL_URL.format(category="A1"), {"pkkNumber": "3333333333"}, format="json"
    )

    assert correction.status_code == status.HTTP_404_NOT_FOUND
    assert declaration.status_code == status.HTTP_404_NOT_FOUND
    profile.refresh_from_db()
    assert profile.pkk_number == "1111111111"
    assert not CandidateProfile.objects.filter(user=user, category="A1").exists()


@pytest.mark.django_db
def test_an_anonymous_caller_is_refused():
    response = APIClient().get(LIST_URL)

    assert response.status_code in (
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
    )
