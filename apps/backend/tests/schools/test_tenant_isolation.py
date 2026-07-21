"""Cross-school (tenant isolation) regression tests for panel detail/mutation
routes (L26-IDENT-01).

Every panel endpoint resolves the caller's membership for the ``school_uuid`` in
the path and then scopes the child-resource lookup by ``membership.school``. The
class of bug these tests guard against is a detail/mutation route that looks a
resource up by uuid without that school filter, letting a legitimate member of
school A reach a resource that belongs to school B.

Each test authenticates as a full manager of school A (so permission gates pass
and the only thing that can produce a 404 is the tenant scope) and calls A's
endpoint with a uuid that belongs to school B.
"""

from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamStatus,
    CourseExamType,
    SchoolAnnouncement,
    SchoolAnnouncementVisibility,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceType,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _panel(school, *parts):
    return f"/api/v1/schools/memberships/{school.uuid}/" + "/".join(parts) + "/"


def _manager_client(school, email):
    return _role_client(school, email, MANAGER_WORK_PERMISSIONS)


def _role_client(school, email, permissions):
    user = create_user(email)
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=permissions,
    )
    client = APIClient()
    client.force_authenticate(user=user)
    return client


# SEC-01 slice 2: the tenant scope must hold for EVERY role, not just a full
# manager — a lower-privileged role hitting an endpoint it can read must still be
# denied another school's resource (404, never that resource's data). Instructor
# and office are the two non-manager tiers that can read student/vehicle detail.
_OFFICE_WORK_PERMISSIONS = {
    **INSTRUCTOR_WORK_PERMISSIONS,
    "canManageStudents": True,
    "canManageDocuments": True,
    "canManageLessons": True,
}
_READ_ROLES = [
    ("manager", MANAGER_WORK_PERMISSIONS),
    ("instructor", INSTRUCTOR_WORK_PERMISSIONS),
    ("office", _OFFICE_WORK_PERMISSIONS),
]


def _vehicle(school):
    return SchoolVehicle.objects.create(
        school=school,
        license_category=get_category("B"),
        brand="Toyota",
        model="Yaris",
        year=2025,
    )


def _enrollment(school, email):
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


def _announcement(school):
    return SchoolAnnouncement.objects.create(
        school=school,
        title="Ogłoszenie B",
        content="Treść ogłoszenia szkoły B.",
        visibility=SchoolAnnouncementVisibility.STAFF,
    )


def _service(school):
    return SchoolService.objects.create(
        school=school,
        name="Usługa B",
        service_type=SchoolServiceType.OTHER,
        fulfillment_type=SchoolServiceFulfillmentType.NONE,
    )


def _staff_user(school, email):
    user = create_user(email)
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    return user


def _exam(school, email):
    return CourseExam.objects.create(
        enrollment=_enrollment(school, email),
        school=school,
        type=CourseExamType.PRACTICAL,
    )


def _document(school, email):
    return CourseDocument.objects.create(
        enrollment=_enrollment(school, email),
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.RECEIVED,
    )


def _setup():
    """Return (client authed as manager of A, school A, school B)."""
    school_a = create_school("OSK A")
    school_b = create_school("OSK B")
    client = _manager_client(school_a, "isolation-manager-a@example.com")
    return client, school_a, school_b


def test_vehicle_detail_hides_other_school_vehicle():
    client, school_a, school_b = _setup()
    vehicle_b = _vehicle(school_b)

    response = client.get(_panel(school_a, "vehicles", str(vehicle_b.uuid)))

    assert response.status_code == 404


def test_vehicle_patch_cannot_touch_other_school_vehicle():
    client, school_a, school_b = _setup()
    vehicle_b = _vehicle(school_b)

    response = client.patch(
        _panel(school_a, "vehicles", str(vehicle_b.uuid)),
        {"brand": "Zhakowana"},
        format="json",
    )

    assert response.status_code == 404
    vehicle_b.refresh_from_db()
    assert vehicle_b.brand == "Toyota"


def test_vehicle_deactivate_cannot_touch_other_school_vehicle():
    client, school_a, school_b = _setup()
    vehicle_b = _vehicle(school_b)

    response = client.post(_panel(school_a, "vehicles", str(vehicle_b.uuid), "deactivate"))

    assert response.status_code == 404
    vehicle_b.refresh_from_db()
    assert vehicle_b.status == SchoolVehicleStatus.ACTIVE


def test_student_detail_hides_other_school_enrollment():
    client, school_a, school_b = _setup()
    enrollment_b = _enrollment(school_b, "isolation-student-b@example.com")

    response = client.get(_panel(school_a, "students", str(enrollment_b.uuid)))

    assert response.status_code == 404


def test_service_detail_hides_other_school_service():
    client, school_a, school_b = _setup()
    service_b = _service(school_b)

    response = client.get(_panel(school_a, "services", str(service_b.uuid)))

    assert response.status_code == 404


def test_service_patch_cannot_touch_other_school_service():
    client, school_a, school_b = _setup()
    service_b = _service(school_b)

    response = client.patch(
        _panel(school_a, "services", str(service_b.uuid)),
        {"name": "Zhakowana"},
        format="json",
    )

    assert response.status_code == 404
    service_b.refresh_from_db()
    assert service_b.name == "Usługa B"


def test_service_delete_cannot_touch_other_school_service():
    client, school_a, school_b = _setup()
    service_b = _service(school_b)

    response = client.delete(_panel(school_a, "services", str(service_b.uuid)))

    assert response.status_code == 404
    assert SchoolService.objects.filter(pk=service_b.pk).exists()


def test_service_deactivate_cannot_touch_other_school_service():
    client, school_a, school_b = _setup()
    service_b = _service(school_b)

    response = client.post(_panel(school_a, "services", str(service_b.uuid), "deactivate"))

    assert response.status_code == 404


def test_staff_detail_hides_other_school_member():
    client, school_a, school_b = _setup()
    member_b = _staff_user(school_b, "isolation-staff-b@example.com")

    response = client.get(_panel(school_a, "staff", str(member_b.uuid)))

    assert response.status_code == 404


def test_exam_patch_cannot_touch_other_school_exam():
    client, school_a, school_b = _setup()
    exam_b = _exam(school_b, "isolation-exam-student-b@example.com")

    response = client.patch(
        _panel(school_a, "exams", str(exam_b.uuid)),
        {"status": "PASSED"},
        format="json",
    )

    assert response.status_code == 404
    exam_b.refresh_from_db()
    assert exam_b.status == CourseExamStatus.SCHEDULED


def test_document_patch_cannot_touch_other_school_document():
    client, school_a, school_b = _setup()
    document_b = _document(school_b, "isolation-doc-student-b@example.com")

    response = client.patch(
        _panel(school_a, "documents", str(document_b.uuid)),
        {"status": "ACCEPTED"},
        format="json",
    )

    assert response.status_code == 404
    document_b.refresh_from_db()
    assert document_b.status == CourseDocumentStatus.RECEIVED


def test_announcement_patch_cannot_touch_other_school_announcement():
    client, school_a, school_b = _setup()
    announcement_b = _announcement(school_b)

    response = client.patch(
        _panel(school_a, "announcements", str(announcement_b.uuid)),
        {"title": "Zhakowane"},
        format="json",
    )

    assert response.status_code == 404
    announcement_b.refresh_from_db()
    assert announcement_b.title == "Ogłoszenie B"


def test_announcement_delete_cannot_touch_other_school_announcement():
    client, school_a, school_b = _setup()
    announcement_b = _announcement(school_b)

    response = client.delete(_panel(school_a, "announcements", str(announcement_b.uuid)))

    assert response.status_code == 404
    assert SchoolAnnouncement.objects.filter(pk=announcement_b.pk).exists()


# --- SEC-01 slice 2: per-role cross-school detail + list isolation ------------


@pytest.mark.parametrize("label,permissions", _READ_ROLES)
def test_student_detail_cross_school_denied_for_every_role(label, permissions):
    school_a = create_school("OSK A students")
    school_b = create_school("OSK B students")
    client = _role_client(school_a, f"iso-student-{label}@example.com", permissions)
    enrollment_b = _enrollment(school_b, f"iso-student-b-{label}@example.com")

    response = client.get(_panel(school_a, "students", str(enrollment_b.uuid)))

    assert response.status_code == 404


@pytest.mark.parametrize("label,permissions", _READ_ROLES)
def test_vehicle_detail_cross_school_denied_for_every_role(label, permissions):
    school_a = create_school("OSK A vehicles")
    school_b = create_school("OSK B vehicles")
    client = _role_client(school_a, f"iso-vehicle-{label}@example.com", permissions)
    vehicle_b = _vehicle(school_b)

    response = client.get(_panel(school_a, "vehicles", str(vehicle_b.uuid)))

    assert response.status_code == 404


def test_student_list_excludes_other_school_enrollments():
    client, school_a, school_b = _setup()
    enrollment_a = _enrollment(school_a, "iso-list-student-a@example.com")
    enrollment_b = _enrollment(school_b, "iso-list-student-b@example.com")

    response = client.get(_panel(school_a, "students"))

    assert response.status_code == 200
    body = str(response.data)
    assert str(enrollment_a.uuid) in body
    assert str(enrollment_b.uuid) not in body


def test_vehicle_list_excludes_other_school_vehicles():
    client, school_a, school_b = _setup()
    vehicle_a = _vehicle(school_a)
    vehicle_b = _vehicle(school_b)

    response = client.get(_panel(school_a, "vehicles"))

    assert response.status_code == 200
    body = str(response.data)
    assert str(vehicle_a.uuid) in body
    assert str(vehicle_b.uuid) not in body


def test_staff_list_excludes_other_school_members():
    client, school_a, school_b = _setup()
    member_b = _staff_user(school_b, "iso-list-staff-b@example.com")

    response = client.get(_panel(school_a, "staff"))

    assert response.status_code == 200
    assert str(member_b.uuid) not in str(response.data)


# --- SEC-01 slice 3: export paths (CSV/PDF bypass the DRF serializer scope) ----

_NONEXISTENT_UUID = "00000000-0000-0000-0000-000000000000"


def test_finance_export_denies_access_to_other_school():
    client, _school_a, school_b = _setup()

    response = client.get(_panel(school_b, "finances", "export"))

    # The caller is a manager of A, not a member of B, so B's export is unreachable.
    assert response.status_code == 404


def test_finance_export_csv_excludes_other_school_student_pii():
    """The finance CSV is built directly from an enrollment queryset, bypassing
    the panel serializers — so it needs its own tenant-scope proof. School A's
    export must never contain a school B student's name or e-mail."""
    client, school_a, school_b = _setup()
    _enrollment(school_a, "iso-finance-a@example.com")
    _enrollment(school_b, "iso-finance-b@example.com")

    response = client.get(_panel(school_a, "finances", "export"))

    assert response.status_code == 200
    body = response.content.decode("utf-8")
    assert "iso-finance-a@example.com" in body
    assert "iso-finance-b@example.com" not in body


def test_documentation_export_denies_access_to_other_school():
    client, _school_a, school_b = _setup()

    response = client.get(_panel(school_b, "lessons", _NONEXISTENT_UUID, "documentation", "export"))

    # Not a member of B — the membership guard rejects before any lesson lookup.
    assert response.status_code == 404
