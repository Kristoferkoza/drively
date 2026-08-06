"""L26-FRM-01 — one gate for the Documents module, not two.

The module was reachable through two different questions: the backend asked for
the documents capability, the student's card asked whether you manage students.
Someone with document permissions but not student permissions could be refused a
button the API would have accepted — and the reverse question could show one the
API refuses.

These tests pin the backend contract the panel now mirrors.
"""

from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import (
    DOCUMENT_MANAGE_PERMISSION_KEYS,
    DOCUMENT_VIEW_PERMISSION_KEYS,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

DOCUMENTS_URL = "/api/v1/schools/memberships/{uuid}/documents/"


def _member(school, slug, permissions):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"docperm-{slug}-{school.pk}@example.com"),
        school=school,
        position=slug,
        permissions=permissions,
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client


def test_document_permissions_do_not_require_managing_students():
    """The two capabilities are separate keys and must stay separate."""
    assert "canManageDocuments" in DOCUMENT_MANAGE_PERMISSION_KEYS
    assert "canViewDocuments" in DOCUMENT_VIEW_PERMISSION_KEYS


def test_a_documents_only_member_reaches_the_documents_module():
    school = create_school("OSK Dokumenty Uprawnienia")
    CourseEnrollment.objects.create(
        user=create_user(f"docperm-student-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = _member(
        school,
        "documents",
        {"canViewDocuments": True, "canManageDocuments": True},
    )

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200


def test_a_member_without_document_permissions_is_refused():
    school = create_school("OSK Dokumenty Bez Uprawnien")
    client = _member(school, "lessons", {"canManageLessons": True})

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_seeing_the_student_list_does_not_open_their_documents():
    """L26-ABAC-07 — `canViewStudents` is not a document permission.

    A receptionist role composed by hand to see who the students are used to
    reach their PKK scans, medical certificates and guardian consents, because
    `canViewStudents` sat in the view group. The three built-in presets all
    carry `canViewDocuments`, so this only ever bit hand-composed roles — which
    is exactly the case the rule was written for.
    """
    assert "canViewStudents" not in DOCUMENT_VIEW_PERMISSION_KEYS

    school = create_school("OSK Recepcja Bez Dokumentow")
    client = _member(school, "reception", {"canViewStudents": True})

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 403
