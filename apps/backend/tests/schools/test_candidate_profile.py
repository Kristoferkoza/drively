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
