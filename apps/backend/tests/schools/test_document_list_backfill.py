"""QA-35: the documents list backfills placeholder rows without a query per course.

The list has always created the placeholder rows a course should have (one per
required document type) before answering, so a course entered by a path that
never synced them still shows up. That safety net used to cost a
``get_or_create`` per required type of every enrollment of the school, on every
request. These tests pin what the backfill produces, so the bulk version can be
held to the same result.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseRequirementStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

DOCUMENTS_URL = "/api/v1/schools/memberships/{uuid}/documents/"


def _school_with_manager(name):
    school = create_school(name)
    user = create_user(f"backfill-{school.pk}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    return school, authenticated_client(user)


def _bare_enrollment(school, slug, **extra):
    """A course with neither documents nor a requirement status, as an import
    or a direct write leaves it."""
    return CourseEnrollment.objects.create(
        user=create_user(f"backfill-student-{slug}-{school.pk}@example.com", **extra),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def _rows(enrollment):
    return {
        document.type: document.status
        for document in CourseDocument.objects.filter(enrollment=enrollment)
    }


def test_the_list_backfills_the_required_placeholders_of_a_bare_course():
    school, client = _school_with_manager("OSK Backfill Pusty")
    enrollment = _bare_enrollment(school, "bare")

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert _rows(enrollment) == {
        CourseDocumentType.PKK: CourseDocumentStatus.MISSING,
        CourseDocumentType.MEDICAL_CERTIFICATE: CourseDocumentStatus.MISSING,
    }
    assert CourseRequirementStatus.objects.filter(enrollment=enrollment).exists()
    assert response.data["totalCount"] == 2
    assert response.data["missingCount"] == 2
    assert response.data["acceptedCount"] == 0
    assert {item["type"] for item in response.data["items"]} == {
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
    }


def test_a_placeholder_starts_accepted_when_the_requirement_is_already_met():
    school, client = _school_with_manager("OSK Backfill Zaliczone")
    enrollment = _bare_enrollment(school, "met")
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        medical_certificate_completed=True,
    )

    client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert _rows(enrollment) == {
        CourseDocumentType.PKK: CourseDocumentStatus.MISSING,
        CourseDocumentType.MEDICAL_CERTIFICATE: CourseDocumentStatus.ACCEPTED,
    }


def test_a_minor_gets_the_guardian_consent_placeholder_too():
    school, client = _school_with_manager("OSK Backfill Zgoda")
    enrollment = _bare_enrollment(school, "minor", birth_date=date(2009, 6, 1))

    client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert set(_rows(enrollment)) == {
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
        CourseDocumentType.GUARDIAN_CONSENT,
    }


def test_a_second_request_adds_nothing_and_keeps_what_the_office_recorded():
    school, client = _school_with_manager("OSK Backfill Powtorka")
    enrollment = _bare_enrollment(school, "again")
    url = DOCUMENTS_URL.format(uuid=school.uuid)
    client.get(url)
    CourseDocument.objects.filter(enrollment=enrollment, type=CourseDocumentType.PKK).update(
        status=CourseDocumentStatus.NEEDS_CORRECTION,
        document_number="12345678901234567890",
    )

    response = client.get(url)

    assert CourseDocument.objects.filter(enrollment=enrollment).count() == 2
    assert _rows(enrollment)[CourseDocumentType.PKK] == CourseDocumentStatus.NEEDS_CORRECTION
    assert response.data["totalCount"] == 2
    assert response.data["missingCount"] == 1
    assert response.data["needsCorrectionCount"] == 1
    assert response.data["acceptedCount"] == 0
