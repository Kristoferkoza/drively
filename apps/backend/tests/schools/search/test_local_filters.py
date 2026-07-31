"""L26-DISC-01 slice 2: local filters, each backed by a source we can trust.

The row's criterion is "start jazd, teoria, weekend, raty i WORD **tylko z
wiarygodnym źródłem**". Four of the five have one. The WORD filter has none: no
model carries which examination centre a school serves, and a checkbox that
quietly matches nothing (or everything) is worse than its absence, so it is not
implemented. That decision is recorded in the spec, not hidden here.
"""

from datetime import date, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseTheoryMode,
    DrivingSchool,
    InstructorBookableLessonSlot,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolStaffMembership,
)
from apps.users.models import User

pytestmark = pytest.mark.django_db


def _school(name: str, **offer_kwargs) -> DrivingSchool:
    school = DrivingSchool.objects.create(
        name=name,
        city="Warszawa",
        street="ul. Testowa 1",
        email=f"{name.lower().replace(' ', '.')}@example.com",
        phone="+48 123 123 123",
        rating=4.5,
        pass_rate=70,
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
        **offer_kwargs,
    )
    return school


def _names(**params) -> set[str]:
    response = APIClient().get("/api/v1/schools/search/", {"category": "B", **params})
    assert response.status_code == 200
    return {item["name"] for item in response.data["items"]}


def _weekend_slot(school: DrivingSchool, *, weekend: bool) -> None:
    user = User.objects.create_user(
        email=f"i.{school.slug}@example.com",
        password="StrongPass123!",
    )
    instructor = SchoolStaffMembership.objects.create(
        school=school,
        user=user,
        position="Instruktor",
    )
    # Walk forward to the next Saturday (or the next Tuesday), so the test does
    # not depend on which day it runs.
    wanted = 5 if weekend else 1
    day = timezone.localdate() + timedelta(days=1)
    while day.weekday() != wanted:
        day += timedelta(days=1)
    InstructorBookableLessonSlot.objects.create(
        school=school,
        instructor=instructor,
        date=day,
        starts_at=time(10, 0),
        ends_at=time(11, 0),
    )


class TestInstalmentsFilter:
    def test_keeps_only_offers_that_allow_instalments(self):
        _school("OSK Raty", installments_available=True)
        _school("OSK Bez Rat", installments_available=False)

        assert _names(installmentsAvailable="true") == {"OSK Raty"}


class TestTheoryModeFilter:
    def _with_theory(self, name: str, mode: str) -> None:
        school = _school(name)
        SchoolCourseTheoryOption.objects.create(
            course_offer=school.course_offers.first(),
            mode=mode,
            name=f"Teoria {mode}",
        )

    def test_matches_the_declared_mode(self):
        self._with_theory("OSK Zdalna", CourseTheoryMode.ONLINE)
        self._with_theory("OSK Stacjonarna", CourseTheoryMode.ON_SITE)

        assert _names(trybTeorii="ONLINE") == {"OSK Zdalna"}

    def test_an_offer_without_theory_options_is_not_a_match(self):
        # No declaration is not the same as "any mode": treating it as a match
        # would put the least described offers in every result.
        _school("OSK Bez Deklaracji")

        assert _names(trybTeorii="ONLINE") == set()

    def test_an_unknown_mode_is_ignored_rather_than_emptying_the_list(self):
        self._with_theory("OSK Zdalna", CourseTheoryMode.ONLINE)

        assert _names(trybTeorii="TELEPATIA") == {"OSK Zdalna"}


class TestCourseStartFilter:
    def test_keeps_courses_starting_by_the_requested_date(self):
        soon = date(2026, 9, 1)
        _school("OSK Wrzesien", next_course_start=soon)
        _school("OSK Grudzien", next_course_start=date(2026, 12, 1))

        assert _names(startDo="2026-09-30") == {"OSK Wrzesien"}

    def test_an_offer_without_a_start_date_is_not_a_match(self):
        _school("OSK Bez Daty")

        assert _names(startDo="2026-12-31") == set()

    def test_a_malformed_date_is_ignored(self):
        _school("OSK Bez Daty")

        assert _names(startDo="kiedykolwiek") == {"OSK Bez Daty"}


class TestWeekendFilter:
    def test_matches_a_published_weekend_slot_not_a_declaration(self):
        weekend_school = _school("OSK Weekendowa")
        weekday_school = _school("OSK Tygodniowa")
        _weekend_slot(weekend_school, weekend=True)
        _weekend_slot(weekday_school, weekend=False)

        assert _names(weekend="true") == {"OSK Weekendowa"}

    def test_a_school_publishing_nothing_does_not_match(self):
        _school("OSK Bez Grafiku")

        assert _names(weekend="true") == set()

    def test_the_filter_is_opt_in(self):
        _school("OSK Bez Grafiku")

        assert _names() == {"OSK Bez Grafiku"}
