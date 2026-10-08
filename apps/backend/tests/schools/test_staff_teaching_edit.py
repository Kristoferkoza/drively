"""The office records which categories an instructor teaches and their record number,
which scheduling, assignment and the lesson card all read.
"""

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolStaffMembershipAudit, SchoolStaffMembershipAuditAction
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.lesson_options import build_school_driving_lesson_options
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("teaching-admin@example.com")
    instructor = create_user("teaching-instructor@example.com")
    admin_membership = create_membership(admin, school, admin_permissions)
    target = create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    target.categories = []
    target.instructor_record_number = ""
    target.save(update_fields=["categories", "instructor_record_number"])

    return authenticated_client(admin), school, admin_membership, target


def _url(school, membership):
    return f"/api/v1/schools/memberships/{school.uuid}/staff/{membership.user.uuid}/teaching/"


def _payload(categories=("B",), record_number="00123/2026"):
    return {"categories": list(categories), "instructorRecordNumber": record_number}


def _offered_for_b(admin_membership, target):
    options = build_school_driving_lesson_options(admin_membership, category="B")
    return str(target.user.uuid) in {item["uuid"] for item in options["instructors"]}


def test_an_owner_sets_categories_and_the_record_number():
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target), _payload([" c ", "b"], " 00123/2026 "), format="json"
    )

    assert response.status_code == 200
    assert response.json() == {"categories": ["B", "C"], "instructorRecordNumber": "00123/2026"}
    target.refresh_from_db()
    assert target.categories == ["B", "C"]
    assert target.instructor_record_number == "00123/2026"

    detail = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/"
    ).json()
    assert detail["categories"] == ["B", "C"]
    assert detail["instructorRecordNumber"] == "00123/2026"


def test_a_change_leaves_who_what_before_and_after_on_the_membership_history():
    client, school, admin_membership, target = _setup()

    client.patch(_url(school, target), _payload(["B"], "00123/2026"), format="json")

    entry = SchoolStaffMembershipAudit.objects.get(membership=target)
    assert entry.action == SchoolStaffMembershipAuditAction.TEACHING_CHANGED
    assert entry.actor == admin_membership.user
    assert entry.from_teaching == {"categories": [], "instructorRecordNumber": ""}
    assert entry.to_teaching == {"categories": ["B"], "instructorRecordNumber": "00123/2026"}

    history = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/membership-audit/"
    ).json()
    assert history["items"][0]["action"] == "TEACHING_CHANGED"
    assert history["items"][0]["toTeaching"] == {
        "categories": ["B"],
        "instructorRecordNumber": "00123/2026",
    }


def test_saving_the_same_values_writes_no_history():
    client, school, _, target = _setup()
    client.patch(_url(school, target), _payload(["B"], "00123/2026"), format="json")

    response = client.patch(_url(school, target), _payload(["b"], " 00123/2026 "), format="json")

    assert response.status_code == 200
    assert SchoolStaffMembershipAudit.objects.filter(membership=target).count() == 1


def test_after_the_edit_the_instructor_is_offered_for_a_b_lesson():
    client, school, admin_membership, target = _setup()
    assert not _offered_for_b(admin_membership, target)

    client.patch(_url(school, target), _payload(["B"]), format="json")

    target.refresh_from_db()
    assert _offered_for_b(admin_membership, target)


def test_the_staff_editor_role_may_set_them_without_the_permissions_editor():
    staff_editor = {**EMPTY_WORK_PERMISSIONS, "canViewStaff": True, "canManageStaff": True}
    client, school, _, target = _setup(admin_permissions=staff_editor)

    response = client.patch(_url(school, target), _payload(), format="json")

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.categories == ["B"]


def test_an_owner_who_also_teaches_sets_their_own():
    client, school, admin_membership, _ = _setup()

    response = client.patch(_url(school, admin_membership), _payload(["B"]), format="json")

    assert response.status_code == 200
    admin_membership.refresh_from_db()
    assert admin_membership.categories == ["B"]


def test_an_empty_list_and_a_blank_number_clear_both():
    client, school, _, target = _setup()
    client.patch(_url(school, target), _payload(["B"]), format="json")

    response = client.patch(_url(school, target), _payload([], ""), format="json")

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.categories == []
    assert target.instructor_record_number == ""


@pytest.mark.parametrize(
    ("categories", "code"),
    [(["B", "Q"], "invalid_categories"), (["B", "b"], "duplicate_categories")],
    ids=["unknown", "duplicate"],
)
def test_a_category_that_is_not_one_is_refused(categories, code):
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), _payload(categories), format="json")

    assert response.status_code == 400
    assert response.json()["categories"][0]
    target.refresh_from_db()
    assert target.categories == []


def test_an_inactive_category_is_refused():
    LicenseCategory.objects.filter(code="T").update(is_active=False)
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), _payload(["T"]), format="json")

    assert response.status_code == 400


def test_a_record_number_longer_than_its_column_is_refused():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), _payload(record_number="1" * 65), format="json")

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.instructor_record_number == ""


def test_a_missing_key_writes_nothing():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), {"categories": ["B"]}, format="json")

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.categories == []


def test_reading_the_roster_is_not_enough():
    viewer = {**EMPTY_WORK_PERMISSIONS, "canViewStaff": True}
    client, school, _, target = _setup(admin_permissions=viewer)

    response = client.patch(_url(school, target), _payload(), format="json")

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.categories == []


def test_an_unauthenticated_request_is_refused():
    _client, school, _, target = _setup()

    response = APIClient().patch(_url(school, target), _payload(), format="json")

    assert response.status_code == 401


def test_another_school_is_not_reachable():
    client, school, _, _ = _setup()
    other_school = create_school("OSK Obca Kadra")
    outsider = create_membership(
        create_user("teaching-outsider@example.com"), other_school, INSTRUCTOR_WORK_PERMISSIONS
    )

    in_other_school = client.patch(_url(other_school, outsider), _payload(), format="json")
    via_own_school = client.patch(_url(school, outsider), _payload(), format="json")

    assert in_other_school.status_code == 404
    assert via_own_school.status_code == 404
    outsider.refresh_from_db()
    assert "B" not in outsider.categories


def test_a_padded_list_is_refused_before_any_lookup():
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target), _payload([f"X{index}" for index in range(33)]), format="json"
    )

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.categories == []
