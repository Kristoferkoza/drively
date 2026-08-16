"""The candidate profile (PKK) belongs to a person and a licence category.

§ 6 ust. 4 pkt 13 of the 2016 regulation says the profile carries "wskazanie,
jakiej kategorii prawa jazdy dotyczy profil", and pkt 3 calls the number a
"unikalny numer identyfikujący profil", not the person. These tests pin that
shape down: one live profile per pair, several categories per person, and an
archived profile stepping out of the way of the next one.
"""

import pytest
from django.db import IntegrityError

from apps.schools.models import CandidateProfile, CandidateProfileStatus
from apps.schools.services import candidate_profile as candidate_profile_service
from tests.helpers.schools import create_user


@pytest.mark.django_db
def test_profile_starts_awaiting_without_a_number():
    profile = CandidateProfile.objects.create(
        user=create_user("pkk-awaiting@example.com"), category="B"
    )

    assert profile.status == CandidateProfileStatus.AWAITING
    assert profile.pkk_number == ""


@pytest.mark.django_db
def test_one_live_profile_per_person_and_category():
    user = create_user("pkk-duplicate@example.com")
    CandidateProfile.objects.create(user=user, category="B")

    with pytest.raises(IntegrityError):
        CandidateProfile.objects.create(user=user, category="B")


@pytest.mark.django_db
def test_the_same_person_may_hold_profiles_for_two_categories():
    user = create_user("pkk-two-categories@example.com")

    CandidateProfile.objects.create(user=user, category="A1")
    CandidateProfile.objects.create(user=user, category="B")

    assert CandidateProfile.objects.filter(user=user).count() == 2


@pytest.mark.django_db
def test_an_archived_profile_frees_the_pair_for_a_new_one():
    user = create_user("pkk-archived@example.com")
    CandidateProfile.objects.create(user=user, category="B", status=CandidateProfileStatus.ARCHIVED)

    CandidateProfile.objects.create(user=user, category="B")

    assert CandidateProfile.objects.filter(user=user, category="B").count() == 2


def test_a_profile_the_reader_may_not_see_reads_as_absent():
    """Row level security answers DoesNotExist, not None.

    The office lists documents across every enrollment it has, finished ones
    included, and for those the profile is out of scope. Reading the descriptor
    straight made the whole document list answer 500.
    """

    class OutOfScope:
        candidate_profile_id = 4321

        @property
        def candidate_profile(self):
            raise CandidateProfile.DoesNotExist

    assert candidate_profile_service.read_for(OutOfScope()) is None


@pytest.mark.django_db
def test_a_profile_in_scope_is_returned_as_it_is():
    user = create_user("pkk-readable@example.com")
    profile = CandidateProfile.objects.create(user=user, category="B", pkk_number="123")

    class InScope:
        candidate_profile_id = profile.pk
        candidate_profile = profile

    assert candidate_profile_service.read_for(InScope()) is profile


def test_a_course_without_a_profile_needs_no_query():
    class Empty:
        candidate_profile_id = None

    assert candidate_profile_service.read_for(Empty()) is None
