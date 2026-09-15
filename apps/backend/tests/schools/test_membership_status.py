import pytest

from apps.schools.models import SchoolStaffMembershipStatus
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.common import get_active_staff_memberships
from apps.schools.selectors.staff import get_assignable_instructors
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_get_active_staff_memberships_excludes_suspended_and_other_states():
    """Regression: suspended must not grant access, matching old is_active=False."""
    user = create_user("membership-status@example.com")
    active_school = create_school("OSK Aktywna")
    suspended_school = create_school("OSK Zawieszona")
    invited_school = create_school("OSK Zaproszenie")

    active_membership = create_membership(
        user,
        active_school,
        {},
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    create_membership(
        user,
        suspended_school,
        {},
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    create_membership(
        user,
        invited_school,
        {},
        status=SchoolStaffMembershipStatus.INVITED,
    )

    memberships = list(get_active_staff_memberships(user))

    assert memberships == [active_membership]


def test_get_assignable_instructors_excludes_suspended_membership():
    """Regression: a school selecting an instructor never sees a suspended one."""
    school = create_school()
    active_user = create_user("assignable-active@example.com")
    suspended_user = create_user("assignable-suspended@example.com")

    active_instructor = create_membership(
        active_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    create_membership(
        suspended_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )

    office = create_membership(
        create_user("assignable-office@example.com"),
        school,
        {},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    assignable = get_assignable_instructors(office)

    assert assignable == [active_instructor]
