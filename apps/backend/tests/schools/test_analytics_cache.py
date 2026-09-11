"""L26-AN-09 slice 1/2: the cache saves work without ever telling a lie.

The measurement came first, as the spec asks, and it says this is not a rescue:
on the demo seed the panel runs 14 queries in about 22 ms warm. So the tests
here are almost all about the two ways a cache can be worse than no cache -
serving stale numbers, and serving one reader's numbers to another.
"""

from datetime import date, timedelta

import pytest
from django.core.cache import cache
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.schools.models import CourseEnrollment
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.analytics import build_school_analytics
from apps.schools.selectors.analytics_cache import (
    bump_analytics_version,
    get_analytics_version,
    payload_cache_key,
)
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def _clear_cache():
    cache.clear()
    yield
    cache.clear()


def _enroll(school, email="analytics-student@example.com"):
    return CourseEnrollment.objects.create(
        user=create_user(email),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )


@pytest.fixture()
def school_with_owner():
    school = create_school("OSK Analityka")
    owner = create_user("analytics-owner@example.com")
    membership = create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enroll(school)
    return school, owner, membership


def test_a_second_visit_does_not_run_the_same_queries(school_with_owner):
    """The row's own criterion, measured rather than assumed."""
    _school, _owner, membership = school_with_owner

    with CaptureQueriesContext(connection) as first:
        build_school_analytics(membership)
    with CaptureQueriesContext(connection) as second:
        build_school_analytics(membership)

    assert len(first.captured_queries) > 0
    assert len(second.captured_queries) == 0, (
        "the second visit still queried: "
        f"{[query['sql'][:60] for query in second.captured_queries]}"
    )


def test_the_two_visits_return_the_same_answer(school_with_owner):
    _school, _owner, membership = school_with_owner

    assert build_school_analytics(membership) == build_school_analytics(membership)


def test_a_reader_without_finances_never_sees_a_cached_money_block(school_with_owner):
    """The failure that matters most: a cache used as an authorization bypass.

    The owner warms the cache with a payload carrying money. An instructor
    asking next must not be handed it.
    """

    school, _owner, owner_membership = school_with_owner
    build_school_analytics(owner_membership)

    instructor = create_user("analytics-instructor@example.com")
    instructor_membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    payload = build_school_analytics(instructor_membership)

    assert payload["showMoney"] is False
    assert payload["money"] is None


def test_the_owner_still_sees_money_after_an_instructor_warmed_the_cache(school_with_owner):
    """And the leak must not be possible in the other direction either."""
    school, _owner, owner_membership = school_with_owner

    instructor = create_user("analytics-instructor-2@example.com")
    instructor_membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    build_school_analytics(instructor_membership)

    payload = build_school_analytics(owner_membership)

    assert payload["showMoney"] is True
    assert payload["money"] is not None


def test_a_new_enrollment_retires_the_cached_answer(school_with_owner):
    """A stale panel is worse than a slow one, so the write has to invalidate."""
    school, _owner, membership = school_with_owner
    before = build_school_analytics(membership)

    _enroll(school, "analytics-student-2@example.com")

    after = build_school_analytics(membership)
    assert after["activeStudentCount"] == before["activeStudentCount"] + 1


def test_one_school_does_not_retire_another_school_cache(school_with_owner):
    school, _owner, membership = school_with_owner
    build_school_analytics(membership)
    version_before = get_analytics_version(school.id)

    other = create_school("OSK Obok")
    _enroll(other, "analytics-elsewhere@example.com")

    assert get_analytics_version(school.id) == version_before


def _key(**overrides):
    return payload_cache_key(
        **{
            "school_id": 1,
            "reach": "school",
            "show_money": True,
            "day": date(2026, 8, 4),
            "version": 1,
            **overrides,
        }
    )


def test_bumping_the_version_changes_the_key():
    assert _key(version=1) != _key(version=2)


def test_the_capability_and_the_day_are_both_in_the_key():
    assert _key(show_money=True) != _key(show_money=False)
    assert _key() != _key(day=date(2026, 8, 4) + timedelta(days=1))


def test_two_reaches_of_one_school_do_not_share_an_entry():
    """A cache that ignores the reach hands one member another member's numbers,
    which is the same leak the capability is in the key to prevent."""
    assert _key(reach="school") != _key(reach="m7")
    assert _key(reach="m7") != _key(reach="m8")


def test_bumping_a_school_that_was_never_cached_is_not_an_error():
    """A write can land before any reader, and that must not raise."""
    assert bump_analytics_version(4242) >= 1
