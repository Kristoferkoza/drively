"""Intra-school scope of the Phase 5 surfaces that were still school-wide.

L26-KUR-01 narrowed the roster to the students a membership actually reaches,
but four readers kept taking a school: the starosta reports, the instalment
schedule, the document list and the exam list. Each of them carries the same
data the roster stopped serving — full names, categories, document numbers,
amounts — so an instructor could page around the narrowing.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstallment,
    SchoolStaffMembership,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

PARTICIPANTS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/participants/"
INTERNAL_EXAMS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/internal-exams/"
COMPLETED_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/completed-participants/"
ANNUAL_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/annual/"
INSTALLMENTS_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/installments/"
DOCUMENTS_URL = "/api/v1/schools/memberships/{uuid}/documents/"
EXAMS_URL = "/api/v1/schools/memberships/{uuid}/exams/"


def _membership(school, slug, permissions):
    return SchoolStaffMembership.objects.create(
        user=create_user(f"{slug}@example.com", first_name="Osoba", last_name=slug),
        school=school,
        position=slug,
        permissions=permissions,
        categories=["B"],
        all_branches=True,
    )


def _enrollment(school, slug, last_name, *, instructor=None):
    return CourseEnrollment.objects.create(
        user=create_user(f"student-{slug}@example.com", first_name="Kursant", last_name=last_name),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
    )


def _client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_instructor_cannot_read_the_starosta_reports():
    school = create_school("OSK Zgloszenia Scope")
    instructor = _membership(school, "instruktor", INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, "obcy", "Nowak")

    client = _client(instructor.user)

    for url in (PARTICIPANTS_URL, INTERNAL_EXAMS_URL, COMPLETED_URL, ANNUAL_URL):
        response = client.get(url.format(uuid=school.uuid))
        assert response.status_code == 403, url


def test_office_still_reads_the_starosta_reports():
    school = create_school("OSK Zgloszenia Biuro")
    office = _membership(school, "biuro", OFFICE_WORK_PERMISSIONS)
    _enrollment(school, "wlasny", "Kowalski")

    response = _client(office.user).get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert len(response.data["participants"]) == 1


def test_instructor_cannot_read_the_instalment_schedule_of_own_student():
    school = create_school("OSK Raty Scope")
    instructor = _membership(school, "instruktor", INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "wlasny", "Kowalski", instructor=instructor)
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1000,
        due_on=timezone.localdate() + timedelta(days=7),
    )

    response = _client(instructor.user).get(
        INSTALLMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert response.status_code == 403


def test_office_still_reads_the_instalment_schedule():
    school = create_school("OSK Raty Biuro")
    office = _membership(school, "biuro", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "kursant", "Kowalski")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1000,
        due_on=timezone.localdate() + timedelta(days=7),
    )

    response = _client(office.user).get(
        INSTALLMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert response.status_code == 200
    assert response.data["totalAmount"] == 1000


def test_instructor_document_list_covers_only_own_students():
    school = create_school("OSK Dokumenty Scope")
    instructor = _membership(school, "instruktor", INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, "wlasny", "Kowalski", instructor=instructor)
    _enrollment(school, "obcy", "Nowak")

    response = _client(instructor.user).get(DOCUMENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    names = {item["studentName"] for item in response.data["items"]}
    assert names <= {"Kursant Kowalski"}


def test_instructor_exam_list_covers_only_own_students():
    school = create_school("OSK Egzaminy Scope")
    instructor = _membership(school, "instruktor", INSTRUCTOR_WORK_PERMISSIONS)
    own = _enrollment(school, "wlasny", "Kowalski", instructor=instructor)
    other = _enrollment(school, "obcy", "Nowak")
    for enrollment in (own, other):
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.INTERNAL,
            type=CourseExamType.THEORY,
            status=CourseExamStatus.SCHEDULED,
        )

    response = _client(instructor.user).get(EXAMS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
