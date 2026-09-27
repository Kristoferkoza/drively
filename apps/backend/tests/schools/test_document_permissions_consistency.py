"""One gate for the Documents module: the panel asks the same documents capability as the
backend, never whether the member manages students.
"""

from datetime import date

import pytest

from apps.schools.permission_key_sets import (
    DOCUMENT_MANAGE_PERMISSION_KEYS,
    DOCUMENT_VIEW_PERMISSION_KEYS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

DOCUMENTS_URL = "/api/v1/schools/memberships/{uuid}/documents/"


def _member(school, slug, permissions):
    membership = create_membership(
        create_user(f"docperm-{slug}-{school.pk}@example.com"),
        school,
        permissions,
    )
    return authenticated_client(membership.user)


def test_document_permissions_do_not_require_managing_students():
    """The two capabilities are separate keys and must stay separate."""
    assert "canManageDocuments" in DOCUMENT_MANAGE_PERMISSION_KEYS
    assert "canViewDocuments" in DOCUMENT_VIEW_PERMISSION_KEYS


def test_a_documents_only_member_reaches_the_documents_module():
    school = create_school("OSK Dokumenty Uprawnienia")
    create_enrollment(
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
    """`canViewStudents` is not a document permission: a role built to see who the students are
    must not reach their PKK scans, medical certificates and guardian consents.
    """
    assert "canViewStudents" not in DOCUMENT_VIEW_PERMISSION_KEYS

    school = create_school("OSK Recepcja Bez Dokumentow")
    client = _member(school, "reception", {"canViewStudents": True})

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 403
