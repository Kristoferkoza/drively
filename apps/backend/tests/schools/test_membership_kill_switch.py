"""L26-LIFE-03, tenant-aware kill-switch on revoke/suspend.

The kill-switch is the per-request membership status gate delivered by LIFE-01:
every panel route resolves the requester's membership through
``get_active_staff_memberships`` (``status=active``), so revoking or suspending a
membership cuts that school's access on the very next request, no token
lifetime window applies. A separate ``token_version`` mechanism would be
redundant here and inconsistent with the single global identity token (one
login), so it is intentionally not built; the deeper "even a forgotten filter
can't leak" floor is tracked as L26-SEC-07 (ORM-level enforcement). These tests
pin the three acceptance criteria so the guarantee cannot silently regress.
"""

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.schools.models import SchoolStaffMembershipStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.membership import transition_membership_status
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _membership(user, school):
    return create_membership(user, school, MANAGER_WORK_PERMISSIONS, position="Manager")


def _school(name):
    """Every school here keeps a second full-access member, so revoking the one
    under test is refused by nothing but the behaviour being tested."""
    school = create_school(name)
    _membership(create_user(f"kill-switch-backup-{school.pk}@example.com"), school)
    return school


def _tokens(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh), str(refresh.access_token)


def _detail(school):
    return f"/api/v1/schools/memberships/{school.uuid}/"


def test_revoke_cuts_active_token_access_to_that_school():
    """Crit 1: after revoke in school A, an already-issued access token no longer
    reaches school A's panel, within the same token's validity window."""
    user = create_user("kill-switch-a@example.com")
    school_a = _school("OSK Kill A")
    school_b = _school("OSK Kill B")
    membership_a = _membership(user, school_a)
    _membership(user, school_b)
    _, access = _tokens(user)

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert client.get(_detail(school_a)).status_code == 200

    transition_membership_status(membership_a, SchoolStaffMembershipStatus.REVOKED)

    assert client.get(_detail(school_a)).status_code == 404


def test_revoke_leaves_other_school_session_valid():
    """Crit 2: revoke in A does not touch the same user's session in B."""
    user = create_user("kill-switch-b@example.com")
    school_a = _school("OSK Keep A")
    school_b = _school("OSK Keep B")
    membership_a = _membership(user, school_a)
    _membership(user, school_b)
    _, access = _tokens(user)

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    transition_membership_status(membership_a, SchoolStaffMembershipStatus.REVOKED)

    assert client.get(_detail(school_b)).status_code == 200
    assert client.get(_detail(school_a)).status_code == 404


def test_refresh_does_not_restore_revoked_school_access():
    """Crit 3: refreshing the token after revoke does not renew access to A."""
    user = create_user("kill-switch-refresh@example.com")
    school_a = _school("OSK Refresh A")
    membership_a = _membership(user, school_a)
    refresh, _ = _tokens(user)

    transition_membership_status(membership_a, SchoolStaffMembershipStatus.REVOKED)

    client = APIClient()
    response = client.post("/api/v1/auth/token/refresh/", {"refresh": refresh}, format="json")
    assert response.status_code == 200

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
    assert client.get(_detail(school_a)).status_code == 404


def test_suspend_also_cuts_access_immediately():
    """Suspend (urlop) is the other kill-switch trigger and must cut access on
    the next request, just like revoke."""
    user = create_user("kill-switch-suspend@example.com")
    school_a = _school("OSK Suspend A")
    membership_a = _membership(user, school_a)
    _, access = _tokens(user)

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert client.get(_detail(school_a)).status_code == 200

    transition_membership_status(membership_a, SchoolStaffMembershipStatus.SUSPENDED)

    assert client.get(_detail(school_a)).status_code == 404


def test_revoke_cuts_data_rich_school_scoped_endpoint():
    """Not only the membership record: a data-rich school-scoped endpoint (the
    dashboard) is also cut on revoke. Guards against a future endpoint that
    forgets to resolve through the active-status helper."""
    user = create_user("kill-switch-dashboard@example.com")
    school_a = _school("OSK Dash A")
    membership_a = _membership(user, school_a)
    _, access = _tokens(user)

    dashboard = f"/api/v1/schools/memberships/{school_a.uuid}/dashboard/"
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert client.get(dashboard).status_code == 200

    transition_membership_status(membership_a, SchoolStaffMembershipStatus.REVOKED)

    assert client.get(dashboard).status_code == 404
