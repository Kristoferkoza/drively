"""The end-of-course document package: it generates nothing new, and decides per document
whether it may be included and whether the reader may see it.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstallment,
    CourseRequirementStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.completion_package import _pkk_returned_at
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)
from tests.schools.lessons.test_documentation_card import (
    _complete,
    _make_ready,
    _two_hour_lesson_fixture,
)

pytestmark = pytest.mark.django_db

PACKAGE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/completion-package/"
INSTALMENTS_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/installments/"
FINANCES_URL = "/api/v1/schools/memberships/{uuid}/finances/"


def _client(school, slug, permissions):
    membership = create_membership(
        create_user(f"package-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        categories=["B"],
    )
    client = authenticated_client(membership.user)
    return client, membership


def _enrollment(school, slug="a", **extra):
    return create_enrollment(
        user=create_user(f"package-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        **extra,
    )


def _keys(response):
    return [item["key"] for item in response.data["documents"]]


def _entry(response, key):
    return next(item for item in response.data["documents"] if item["key"] == key)


def test_the_package_lists_what_is_ready_and_why_the_rest_is_not():
    school = create_school("OSK Pakiet")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    certificate = next(
        item for item in response.data["documents"] if item["key"] == "completionCertificate"
    )
    assert certificate["available"] is False
    # "Not yet earned" is a different answer from "nothing here".
    assert "nie zostało jeszcze wydane" in certificate["reason"]


def test_the_package_reports_the_closing_date_of_the_course():
    school = create_school("OSK Pakiet Zamkniety")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    closed_at = timezone.now()
    enrollment = _enrollment(school, "closed", closed_at=closed_at)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["isClosed"] is True
    assert response.data["closedAt"] is not None


def test_money_stays_out_of_the_package_for_whoever_cannot_see_finances():
    """The spec is explicit: lesson-record access is not financial access."""
    school = create_school("OSK Pakiet Finanse")
    enrollment = _enrollment(school, "money")
    CourseInstallment.objects.create(enrollment=enrollment, amount=1000, due_on=date(2026, 3, 1))

    manager_client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    instructor_client, _ = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    manager = manager_client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))
    instructor = instructor_client.get(
        PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert "settlement" in _keys(manager)
    if instructor.status_code == 200:
        assert "settlement" not in _keys(instructor)


def test_the_package_counts_what_is_ready():
    school = create_school("OSK Pakiet Licznik")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "count")

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    ready = sum(1 for item in response.data["documents"] if item["available"])
    assert response.data["readyCount"] == ready
    assert response.data["totalCount"] == len(response.data["documents"])


def test_the_package_remembers_the_pkk_has_to_go_back():
    """The profile is a physical thing the office returns."""
    school = create_school("OSK Pakiet PKK")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pkk")
    CourseRequirementStatus.objects.create(enrollment=enrollment)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    entry = next(item for item in response.data["documents"] if item["key"] == "pkkReturn")
    assert entry["available"] is False
    assert "nie zostal jeszcze zwrocony" in entry["reason"].replace("ł", "l").replace("ó", "o")


def test_a_returned_pkk_is_marked_done():
    school = create_school("OSK Pakiet PKK Zwrocony")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pkk-done")
    profile = CandidateProfile.objects.create(
        user=enrollment.user,
        category=enrollment.category,
        pkk_number="PKK-ZWROT",
        status=CandidateProfileStatus.AVAILABLE,
        released_at=timezone.now(),
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    entry = next(item for item in response.data["documents"] if item["key"] == "pkkReturn")
    assert entry["available"] is True


def test_a_pkk_out_of_the_readers_rls_scope_reads_as_not_yet_returned():
    """1 of 97 courses 500'd the whole package for this reason."""

    class OutOfScopeRequirements:
        candidate_profile_id = 4321

        @property
        def candidate_profile(self):
            raise CandidateProfile.DoesNotExist

    class Enrollment:
        closed_at = None
        requirement_status = OutOfScopeRequirements()

    assert _pkk_returned_at(Enrollment()) is None


def test_a_course_of_another_school_has_no_package():
    """The archive download reads this first, so a foreign course has to end here."""
    school = create_school("OSK Pakiet Własna")
    other = create_school("OSK Pakiet Obca")
    foreign = _enrollment(other, "foreign")
    client, _ = _client(school, "manager", OWNER_WORK_PERMISSIONS)

    through_own_school = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=foreign.uuid))
    through_its_school = client.get(PACKAGE_URL.format(uuid=other.uuid, enrollment=foreign.uuid))

    assert through_own_school.status_code in (403, 404)
    assert through_its_school.status_code in (403, 404)


def test_the_training_record_counts_only_once_its_documentation_is_complete():
    _student, _user, school, enrollment, instructor, lesson = _two_hour_lesson_fixture()
    lesson.start_location = "Plac manewrowy przy szkole"
    lesson.save(update_fields=["start_location"])
    _make_ready(school, instructor, lesson.vehicle)
    client, membership = _client(school, "records", OWNER_WORK_PERMISSIONS)
    url = PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)

    draft = client.get(url)
    _complete(lesson, membership.user, kilometers=Decimal("12.5"), sign=True)
    ready = client.get(url)

    assert _entry(draft, "trainingRecord")["available"] is False
    assert "zakładce Jazdy" in _entry(draft, "trainingRecord")["reason"]
    assert _entry(ready, "trainingRecord")["available"] is True
    assert ready.data["readyCount"] == draft.data["readyCount"] + 1


def test_an_internal_exam_sheet_counts_only_once_the_exam_has_a_result():
    school = create_school("OSK Pakiet Egzamin")
    client, _ = _client(school, "exam", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "exam")
    url = PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    scheduled_at = timezone.now()
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=scheduled_at,
    )

    pending = client.get(url)
    CourseExam.objects.filter(pk=exam.pk).update(status=CourseExamStatus.PASSED)
    # A later attempt that never happened does not hide the result already on record.
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.CANCELLED,
        scheduled_at=scheduled_at + timedelta(days=7),
    )
    resolved = client.get(url)

    assert _entry(pending, "internalExam")["available"] is False
    assert _entry(pending, "internalExam")["reason"] == "Egzamin wewnętrzny nie ma jeszcze wyniku."
    assert _entry(resolved, "internalExam")["route"] == f"egzamin/{exam.uuid}"
    assert resolved.data["readyCount"] == pending.data["readyCount"] + 1


def test_the_settlement_owes_what_the_instalment_and_finance_views_owe():
    """A paid deposit and an unscheduled part of the price are owed in all three places."""
    school = create_school("OSK Pakiet Zaliczka")
    client, _ = _client(school, "deposit", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "deposit", total_price=4200)
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1000, due_on=date(2026, 3, 1), paid_at=timezone.now()
    )
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1200, due_on=timezone.localdate() + timedelta(days=30)
    )

    package = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))
    instalments = client.get(INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))
    finances = client.get(FINANCES_URL.format(uuid=school.uuid))

    row = next(
        item
        for item in finances.data["payments"]
        if str(item["enrollmentUuid"]) == str(enrollment.uuid)
    )
    assert instalments.data["outstandingAmount"] == 3200
    assert row["outstandingAmount"] == 3200
    assert _entry(package, "settlement")["reason"] == "Do rozliczenia pozostało 3200 zł."


def test_an_imported_course_without_instalments_still_owes_the_rest_of_its_price():
    """The money paid before the import counts, and the part never scheduled is still owed."""
    school = create_school("OSK Pakiet Import")
    client, _ = _client(school, "import", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "import", total_price=3000, prepaid_before_import=1000)

    package = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert _entry(package, "settlement")["reason"] == "Do rozliczenia pozostało 2000 zł."
