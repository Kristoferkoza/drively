"""QA-49: the path that creates a course creates its placeholder documents.

Every course has to collect a set of documents that follows from its category
and its learner, and the panel shows one placeholder row per required type
before anything is handed in. Until QA-49 those rows were created by the
documents **list**, on every request, for every course of the school: a read
that wrote, and whose cost grew with the school rather than with the page.

So these tests come in two halves. The first pins what a placeholder set looks
like, which is what QA-35 established and what the bulk helper still has to
produce. The second pins that each path which can create a course leaves that
set behind, and that the list itself no longer writes at all.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseRequirementStatus,
    SchoolCourseOffer,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.documents import ensure_school_course_documents
from apps.schools.services.roster_import import apply_student_import, plan_student_import
from apps.schools.services.student_enrollment import create_school_student_enrollment
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

DOCUMENTS_URL = "/api/v1/schools/memberships/{uuid}/documents/"
READINESS_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/readiness/"
STUDENT_HEADER = "email,imie,nazwisko,telefon,kategoria,data_rozpoczecia,jazdy_odbyte,teoria_odbyta"
BARE_SET = {
    CourseDocumentType.PKK: CourseDocumentStatus.MISSING,
    CourseDocumentType.MEDICAL_CERTIFICATE: CourseDocumentStatus.MISSING,
}


def _school_with_manager(name):
    school = create_school(name)
    user = create_user(f"placeholders-{school.pk}@example.com")
    membership = create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    return school, membership, authenticated_client(user)


def _bare_enrollment(school, slug, **extra):
    """A course with neither documents nor a requirement status, as a direct
    write leaves it."""
    return create_enrollment(
        user=create_user(f"placeholders-student-{slug}-{school.pk}@example.com", **extra),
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


def _roster(*rows):
    return "\n".join([STUDENT_HEADER, *rows]) + "\n"


def test_the_bulk_helper_creates_the_required_placeholders_of_a_bare_course():
    school, _, client = _school_with_manager("OSK Placeholder Pusty")
    enrollment = _bare_enrollment(school, "bare")

    ensure_school_course_documents(school)
    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert _rows(enrollment) == BARE_SET
    assert CourseRequirementStatus.objects.filter(enrollment=enrollment).exists()
    assert response.data["totalCount"] == 2
    assert response.data["missingCount"] == 2
    assert response.data["acceptedCount"] == 0
    assert {item["type"] for item in response.data["items"]} == {
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
    }


def test_a_placeholder_starts_accepted_when_the_requirement_is_already_met():
    school, _, _client = _school_with_manager("OSK Placeholder Zaliczone")
    enrollment = _bare_enrollment(school, "met")
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        medical_certificate_completed=True,
    )

    ensure_school_course_documents(school)

    assert _rows(enrollment) == {
        CourseDocumentType.PKK: CourseDocumentStatus.MISSING,
        CourseDocumentType.MEDICAL_CERTIFICATE: CourseDocumentStatus.ACCEPTED,
    }


def test_a_minor_gets_the_guardian_consent_placeholder_too():
    school, _, _client = _school_with_manager("OSK Placeholder Zgoda")
    enrollment = _bare_enrollment(school, "minor", birth_date=date(2009, 6, 1))

    ensure_school_course_documents(school)

    assert set(_rows(enrollment)) == {
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
        CourseDocumentType.GUARDIAN_CONSENT,
    }


def test_a_second_run_adds_nothing_and_keeps_what_the_office_recorded():
    school, _, client = _school_with_manager("OSK Placeholder Powtorka")
    enrollment = _bare_enrollment(school, "again")
    url = DOCUMENTS_URL.format(uuid=school.uuid)
    ensure_school_course_documents(school)
    CourseDocument.objects.filter(enrollment=enrollment, type=CourseDocumentType.PKK).update(
        status=CourseDocumentStatus.NEEDS_CORRECTION,
        document_number="12345678901234567890",
    )

    ensure_school_course_documents(school)
    response = client.get(url)

    assert CourseDocument.objects.filter(enrollment=enrollment).count() == 2
    assert _rows(enrollment)[CourseDocumentType.PKK] == CourseDocumentStatus.NEEDS_CORRECTION
    assert response.data["totalCount"] == 2
    assert response.data["missingCount"] == 1
    assert response.data["needsCorrectionCount"] == 1
    assert response.data["acceptedCount"] == 0


def test_enrolling_from_the_panel_creates_the_placeholders():
    school, membership, _client = _school_with_manager("OSK Placeholder Panel")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )

    enrollment = create_school_student_enrollment(
        membership=membership,
        user=create_user(f"panel-learner-{school.pk}@example.com"),
        created_by=membership.user,
        offer=offer,
        total_price=4200,
    )

    assert _rows(enrollment) == BARE_SET


def test_importing_a_roster_creates_the_placeholders():
    school, _, _client = _school_with_manager("OSK Placeholder Import")
    plan = plan_student_import(
        school,
        _roster(
            "import-a@example.com,Anna,Kowalska,600100200,B,2026-03-01,0,0",
            "import-b@example.com,Bartek,Nowak,600100201,B,2026-03-01,0,0",
        ),
    )

    assert apply_student_import(school, plan) == 2

    enrollments = list(CourseEnrollment.objects.filter(school=school))
    assert len(enrollments) == 2
    for enrollment in enrollments:
        assert _rows(enrollment) == BARE_SET


def test_reading_the_list_writes_nothing():
    """The point of the whole row: a course that somehow has no placeholders is
    not repaired by looking at it. The list reports what is there, and the path
    that created the course is what put it there."""
    school, _, client = _school_with_manager("OSK Placeholder Odczyt")
    enrollment = _bare_enrollment(school, "read-only")

    response = client.get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert CourseDocument.objects.filter(enrollment=enrollment).count() == 0
    assert CourseRequirementStatus.objects.filter(enrollment=enrollment).count() == 0
    assert response.data["totalCount"] == 0
    assert response.data["items"] == []


def test_reading_the_readiness_card_writes_nothing():
    """The checklist used to hold the last read that wrote. Its one remaining
    job was a course whose required set grew after it was created, because the
    catalog row changed: the card created the placeholder while rendering. It
    now reports the requirement off the catalog, unmet, and leaves the writing
    to the paths that create a course."""
    school, _, client = _school_with_manager("OSK Placeholder Karta")
    enrollment = _bare_enrollment(school, "readiness")
    ensure_school_course_documents(school)
    category = get_category("B")
    category.requires_psychological_certificate = True
    category.save(update_fields=["requires_psychological_certificate"])

    response = client.get(
        READINESS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
    )

    assert response.status_code == 200
    assert response.data["psychologicalCertificateRequired"] is True
    item = next(
        entry
        for entry in response.data["items"]
        if entry["key"] == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE.lower()
    )
    assert item["status"] == "MISSING"
    # The card rendered the requirement without inventing a row for it.
    assert _rows(enrollment) == BARE_SET


def test_an_import_fills_a_school_that_was_left_without_placeholders():
    """The import is the one path with an administrator present for a whole
    roster, so it fills the school rather than only the rows it just wrote.
    That is what stands in for a backfill command."""
    school, _, _client = _school_with_manager("OSK Placeholder Naprawa")
    older = _bare_enrollment(school, "older")
    plan = plan_student_import(
        school,
        _roster("repair@example.com,Celina,Wisniewska,600100202,B,2026-03-01,0,0"),
    )

    apply_student_import(school, plan)

    assert _rows(older) == BARE_SET
    assert CourseEnrollment.objects.filter(school=school).count() == 2


def test_filling_in_a_birth_date_adds_the_guardian_consent_the_course_now_needs():
    """Neither enrolment path asks for a date of birth, so a course is normally
    created before anybody knows whether guardian consent applies. The profile
    is where that answer first exists, so that is where the row is created."""
    school, membership, _client = _school_with_manager("OSK Placeholder Data")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    learner = create_user(f"minor-learner-{school.pk}@example.com")
    enrollment = create_school_student_enrollment(
        membership=membership,
        user=learner,
        created_by=membership.user,
        offer=offer,
        total_price=4200,
    )
    assert _rows(enrollment) == BARE_SET

    response = authenticated_client(learner).patch(
        "/api/v1/auth/me/",
        {"birthDate": "2010-06-01"},
        format="json",
    )

    assert response.status_code == 200
    assert set(_rows(enrollment)) == {
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
        CourseDocumentType.GUARDIAN_CONSENT,
    }


def test_a_birth_date_that_does_not_change_the_requirements_adds_nothing():
    school, membership, _client = _school_with_manager("OSK Placeholder Pelnoletni")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    learner = create_user(f"adult-learner-{school.pk}@example.com")
    enrollment = create_school_student_enrollment(
        membership=membership,
        user=learner,
        created_by=membership.user,
        offer=offer,
        total_price=4200,
    )

    response = authenticated_client(learner).patch(
        "/api/v1/auth/me/",
        {"birthDate": "1995-06-01"},
        format="json",
    )

    assert response.status_code == 200
    assert _rows(enrollment) == BARE_SET
