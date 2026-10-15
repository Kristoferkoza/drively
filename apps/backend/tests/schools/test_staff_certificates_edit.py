"""An admin records an instructor's teaching-eligibility deadlines,
which feed the staff card and the operations-inbox alert.
"""

import datetime

import pytest
from rest_framework.test import APIClient

from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("certificates-admin@example.com")
    colleague = create_user("certificates-colleague@example.com")
    admin_membership = create_membership(admin, school, admin_permissions)
    target = create_membership(colleague, school, EMPTY_WORK_PERMISSIONS)

    client = authenticated_client(admin)
    return client, school, admin_membership, target


def _url(school, membership):
    return f"/api/v1/schools/memberships/{school.uuid}/staff/{membership.user.uuid}/certificates/"


# All three keys are required: a partial payload
# is a 400, not a silent partial wipe. Every test sends the full set through
# this helper, `None` clears a date.
def _payload(medical=None, psychological=None, licence=None):
    return {
        "medicalExamValidUntil": medical,
        "psychologicalExamValidUntil": psychological,
        "instructorLicenceValidUntil": licence,
    }


def test_an_admin_records_all_three_deadlines():
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        _payload(
            medical="2027-01-15",
            psychological="2027-02-20",
            licence="2028-03-01",
        ),
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.medical_exam_valid_until == datetime.date(2027, 1, 15)
    assert target.psychological_exam_valid_until == datetime.date(2027, 2, 20)
    assert target.instructor_licence_valid_until == datetime.date(2028, 3, 1)
    # `response.data` holds the pre-render Python values `Response()` was built
    # from; `response.json()` decodes what actually went over the wire, the
    # ISO date string the web client's Zod schema parses.
    assert response.data["medicalExamValidUntil"] == datetime.date(2027, 1, 15)
    assert response.json()["medicalExamValidUntil"] == "2027-01-15"


def test_the_roster_carries_the_deadlines_and_leaves_untracked_ones_empty():
    client, school, admin_membership, target = _setup()
    client.patch(_url(school, target), _payload(licence="2028-03-01"), format="json")

    rows = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/").json()["items"]

    by_uuid = {row["uuid"]: row for row in rows}
    assert by_uuid[str(target.user.uuid)]["instructorLicenceValidUntil"] == "2028-03-01"
    assert by_uuid[str(target.user.uuid)]["medicalExamValidUntil"] is None
    assert by_uuid[str(admin_membership.user.uuid)]["psychologicalExamValidUntil"] is None


def test_a_missing_key_is_rejected_rather_than_silently_clearing():
    """This is public REST surface under PATCH with no audit trail on this
    field: a client that leaves a key out gets a 400 instead of silently
    wiping the other two dates it never mentioned."""
    client, school, _, target = _setup()
    target.medical_exam_valid_until = datetime.date(2026, 6, 1)
    target.psychological_exam_valid_until = datetime.date(2026, 6, 1)
    target.save()

    response = client.patch(
        _url(school, target),
        {"instructorLicenceValidUntil": "2028-03-01"},
        format="json",
    )

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.medical_exam_valid_until == datetime.date(2026, 6, 1)
    assert target.psychological_exam_valid_until == datetime.date(2026, 6, 1)
    assert target.instructor_licence_valid_until is None


def test_an_explicit_null_clears_a_single_date():
    client, school, _, target = _setup()
    target.medical_exam_valid_until = datetime.date(2026, 6, 1)
    target.psychological_exam_valid_until = datetime.date(2026, 7, 1)
    target.save()

    response = client.patch(
        _url(school, target),
        _payload(medical=None, psychological="2026-07-01"),
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.medical_exam_valid_until is None
    assert target.psychological_exam_valid_until == datetime.date(2026, 7, 1)


def test_an_admin_can_record_their_own_deadlines():
    """Unlike permissions and branches, this is not an access grant: recording
    your own medical exam date cannot escalate your own access, so a solo
    owner-instructor school can keep it current without a second admin."""
    client, school, admin_membership, _ = _setup()

    response = client.patch(
        _url(school, admin_membership),
        _payload(medical="2027-01-15"),
        format="json",
    )

    assert response.status_code == 200
    admin_membership.refresh_from_db()
    assert admin_membership.medical_exam_valid_until == datetime.date(2027, 1, 15)


def test_a_membership_without_the_manage_permissions_capability_is_refused():
    roster_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStaff": True,
        "canManageStaff": True,
    }
    client, school, _, target = _setup(admin_permissions=roster_only)

    response = client.patch(
        _url(school, target),
        _payload(medical="2027-01-15"),
        format="json",
    )

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.medical_exam_valid_until is None


def test_an_unauthenticated_request_is_refused():
    school = create_school()
    target = create_membership(
        create_user("certificates-anon-target@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
    )

    response = APIClient().patch(
        _url(school, target),
        _payload(medical="2027-01-15"),
        format="json",
    )

    assert response.status_code == 401
    target.refresh_from_db()
    assert target.medical_exam_valid_until is None


def test_a_membership_from_another_school_is_not_reachable():
    """The caller is not in `other_school` at all, so this proves only the shared membership lookup;
    the next test covers a `staff_uuid` from another school.
    """
    client, _, _, _ = _setup()
    other_school = create_school("OSK Obca")
    outsider = create_membership(
        create_user("certificates-outsider@example.com"),
        other_school,
        EMPTY_WORK_PERMISSIONS,
    )

    response = client.patch(
        _url(other_school, outsider),
        _payload(medical="2027-01-15"),
        format="json",
    )

    assert response.status_code == 404
    outsider.refresh_from_db()
    assert outsider.medical_exam_valid_until is None


def test_a_staff_uuid_from_another_school_is_not_reachable():
    """The caller's own school in the URL but another school's `staff_uuid`:
    the target lookup filters by `school=membership.school`, so it is a 404.
    """
    client, school, _, _ = _setup()
    other_school = create_school("OSK Obca Legitymacje")
    outsider = create_membership(
        create_user("certificates-cross-school@example.com"),
        other_school,
        EMPTY_WORK_PERMISSIONS,
    )

    response = client.patch(
        _url(school, outsider),
        _payload(medical="2027-01-15"),
        format="json",
    )

    assert response.status_code == 404
    outsider.refresh_from_db()
    assert outsider.medical_exam_valid_until is None


def test_an_invalid_date_is_rejected():
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        _payload(medical="not-a-date"),
        format="json",
    )

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.medical_exam_valid_until is None
