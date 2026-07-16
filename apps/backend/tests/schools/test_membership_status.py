import pytest

from apps.schools.models import SchoolStaffMembership, SchoolStaffMembershipStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.common import get_active_staff_memberships
from apps.schools.services.student_instructors import get_assignable_instructors
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_get_active_staff_memberships_excludes_suspended_and_other_states():
    """Regression: suspended must not grant access, matching old is_active=False."""
    user = create_user("membership-status@example.com")
    active_school = create_school("OSK Aktywna")
    suspended_school = create_school("OSK Zawieszona")
    invited_school = create_school("OSK Zaproszenie")

    active_membership = SchoolStaffMembership.objects.create(
        user=user,
        school=active_school,
        position="Instruktor",
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    SchoolStaffMembership.objects.create(
        user=user,
        school=suspended_school,
        position="Instruktor",
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    SchoolStaffMembership.objects.create(
        user=user,
        school=invited_school,
        position="Instruktor",
        status=SchoolStaffMembershipStatus.INVITED,
    )

    memberships = list(get_active_staff_memberships(user))

    assert memberships == [active_membership]


def test_get_assignable_instructors_excludes_suspended_membership():
    """Regression: a school selecting an instructor never sees a suspended one."""
    school = create_school()
    active_user = create_user("assignable-active@example.com")
    suspended_user = create_user("assignable-suspended@example.com")

    active_instructor = SchoolStaffMembership.objects.create(
        user=active_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    SchoolStaffMembership.objects.create(
        user=suspended_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )

    assignable = get_assignable_instructors(school)

    assert assignable == [active_instructor]
