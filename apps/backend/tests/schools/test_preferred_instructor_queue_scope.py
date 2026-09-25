"""A queue header that names an instructor the reader cannot reach elsewhere.

The gate on this endpoint is the permission to view students, which a member
scoped to one branch holds too. The queue rows were already narrowed, but the
instructor in the header was resolved across the whole school, so a uuid alone
confirmed that another branch's instructor exists and handed back their name.
"""

import pytest
from django.urls import reverse

from apps.schools.models import Branch
from apps.schools.models.choices import SchoolStaffDataScope, SchoolStaffMembershipStatus
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _instructor(school, email, branch=None):
    instructor = create_membership(
        create_user(email, first_name="Marta", last_name="Instruktorka"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    if branch is not None:
        instructor.branches.add(branch)
    return instructor


def _queue(reader, school, instructor):
    url = reverse(
        "school-student-preferred-instructor-queue",
        kwargs={"school_uuid": school.uuid, "instructor_uuid": instructor.user.uuid},
    )
    return authenticated_client(reader.user).get(url)


def test_the_queue_header_stays_inside_the_readers_branch():
    school = create_school("OSK Zasieg Kolejki")
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgorze")

    reader = create_membership(
        create_user("queue-scope-reader@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    reader.branches.add(here)

    own = _instructor(school, "queue-scope-own@example.com", branch=here)
    foreign = _instructor(school, "queue-scope-foreign@example.com", branch=elsewhere)
    school_wide = _instructor(school, "queue-scope-school-wide@example.com")

    # Out of reach answers exactly like absent, so the uuid cannot be used to
    # confirm that another branch's instructor exists.
    assert _queue(reader, school, foreign).status_code == 404
    assert _queue(reader, school, own).status_code == 200
    # An instructor on no branch in particular belongs to the school at large,
    # so every branch office reaches them.
    assert _queue(reader, school, school_wide).status_code == 200


def test_a_suspended_instructor_has_no_queue():
    school = create_school("OSK Zawieszony Instruktor")
    reader = create_membership(
        create_user("queue-suspended-reader@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    suspended = _instructor(school, "queue-suspended@example.com")
    assert _queue(reader, school, suspended).status_code == 200

    suspended.status = SchoolStaffMembershipStatus.SUSPENDED
    suspended.save(update_fields=["status"])

    # A suspended instructor takes no learner, so the queue answers as for a stranger.
    assert _queue(reader, school, suspended).status_code == 404
