from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    LessonOfficialEntryStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.operations_inbox import bucket_for_due_at
from tests.helpers.schools import create_school, create_user
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db


def _make_manager(school):
    manager = create_user(f"inbox-manager-{school.pk}@example.com")
    return manager, SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    )


def _inbox(client, school):
    return client.get(f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/")


def _item(response, event_type):
    return next(item for item in response.data["items"] if item["eventType"] == event_type)


def test_lesson_documentation_missing_appears_and_vanishes_when_resolved():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    item = _item(response, "LESSON_DOCUMENTATION_MISSING")
    assert item["bucket"] == "PRZETERMINOWANE"
    assert item["pilne"] is True
    assert item["subjectType"] == "lesson_official_entry"
    assert item["subjectUuid"] == str(entry.uuid)
    assert item["student"]["uuid"] == str(entry.enrollment.user.uuid)
    assert item["instructor"]["uuid"] == str(entry.lesson.instructor.user.uuid)
    assert item["owner"]["membershipUuid"] == str(entry.lesson.instructor.user.uuid)

    entry.status = LessonOfficialEntryStatus.SIGNED
    entry.save(update_fields=["status", "updated_at"])

    response = _inbox(client, entry.school)
    assert all(row["eventType"] != "LESSON_DOCUMENTATION_MISSING" for row in response.data["items"])


def test_lesson_signature_missing_uses_instructor_overdue_bucket():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    item = _item(response, "LESSON_SIGNATURE_MISSING")
    assert item["bucket"] == "DZIS"
    assert item["pilne"] is True


def test_documentation_items_hidden_without_permission():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    user = create_user("inbox-no-doc-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=entry.school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    assert response.data["items"] == []
    assert response.data["counts"]["total"] == 0


def test_counts_match_returned_items():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    counts = response.data["counts"]
    items = response.data["items"]
    assert counts["total"] == len(items)
    assert sum(counts["byBucket"].values()) == len(items)
    assert sum(counts["byType"].values()) == len(items)


def test_operations_inbox_requires_school_membership():
    user = create_user("inbox-outside@example.com")
    school = create_school("OSK Prywatna Skrzynka")
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 404


def _create_proposal(
    school, *, manager, expires_at, status=InstructorAssignmentProposalStatus.PENDING
):
    student = create_user(
        f"proposal-student-{InstructorAssignmentProposal.objects.count()}@example.com"
    )
    instructor = create_user(
        f"proposal-instructor-{InstructorAssignmentProposal.objects.count()}@example.com"
    )
    instructor_membership = SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=5),
    )
    return InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=instructor_membership,
        created_by=manager,
        status=status,
        expires_at=expires_at,
    )


def test_instructor_proposal_pending_appears_with_soon_bucket():
    school = create_school("OSK Propozycje")
    manager, _ = _make_manager(school)
    expires_at = timezone.now() + timedelta(hours=10)
    proposal = _create_proposal(school, manager=manager, expires_at=expires_at)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    expected_bucket, expected_pilne = bucket_for_due_at(expires_at, now=timezone.now())
    item = _item(response, "INSTRUCTOR_PROPOSAL_PENDING")
    assert item["bucket"] == expected_bucket
    assert item["pilne"] == expected_pilne
    assert item["pilne"] is True
    assert item["subjectType"] == "instructor_assignment_proposal"
    assert item["subjectUuid"] == str(proposal.uuid)
    assert item["student"]["uuid"] == str(proposal.enrollment.user.uuid)
    assert item["instructor"]["uuid"] == str(proposal.proposed_instructor.user.uuid)
    assert item["owner"]["membershipUuid"] == str(proposal.proposed_instructor.user.uuid)


def test_instructor_proposal_pending_disappears_once_accepted():
    school = create_school("OSK Propozycje Zaakceptowane")
    manager, _ = _make_manager(school)
    expires_at = timezone.now() + timedelta(days=2)
    proposal = _create_proposal(school, manager=manager, expires_at=expires_at)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)
    expected_bucket, _ = bucket_for_due_at(expires_at, now=timezone.now())
    item = _item(response, "INSTRUCTOR_PROPOSAL_PENDING")
    assert item["bucket"] == expected_bucket

    proposal.status = InstructorAssignmentProposalStatus.ACCEPTED
    proposal.save(update_fields=["status", "updated_at"])

    response = _inbox(client, school)
    assert all(row["eventType"] != "INSTRUCTOR_PROPOSAL_PENDING" for row in response.data["items"])


def test_instructor_proposal_pending_excludes_already_expired():
    school = create_school("OSK Propozycje Wygasle")
    manager, _ = _make_manager(school)
    _create_proposal(school, manager=manager, expires_at=timezone.now() - timedelta(hours=1))
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    assert all(row["eventType"] != "INSTRUCTOR_PROPOSAL_PENDING" for row in response.data["items"])


def test_instructor_proposal_pending_hidden_without_permission():
    school = create_school("OSK Propozycje Bez Uprawnien")
    manager, _ = _make_manager(school)
    _create_proposal(school, manager=manager, expires_at=timezone.now() + timedelta(days=1))
    user = create_user("inbox-no-proposal-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "INSTRUCTOR_PROPOSAL_PENDING" for row in response.data["items"])


def _create_lesson(school, *, status, ends_at, with_instructor=True):
    # DrivingLesson always requires exactly one of enrollment/driving_hour_balance
    # (see driving_lesson_single_source constraint), so enrollment stays required
    # here; only the instructor FK (SET_NULL) is exercised as nullable.
    category = LicenseCategory.objects.get(code="B")
    student = create_user(f"lesson-student-{DrivingLesson.objects.count()}@example.com")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=5),
    )
    instructor = None
    if with_instructor:
        instructor_user = create_user(
            f"lesson-instructor-{DrivingLesson.objects.count()}@example.com"
        )
        instructor = SchoolStaffMembership.objects.create(
            user=instructor_user,
            school=school,
            permissions=INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
        )
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        status=status,
        starts_at=ends_at - timedelta(hours=1),
        ends_at=ends_at,
    )


def test_lesson_requires_settlement_appears_and_vanishes_when_completed():
    school = create_school("OSK Rozliczenia")
    manager, _ = _make_manager(school)
    lesson = _create_lesson(
        school, status=DrivingLessonStatus.SCHEDULED, ends_at=timezone.now() - timedelta(hours=5)
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    item = _item(response, "LESSON_REQUIRES_SETTLEMENT")
    assert item["bucket"] == "PRZETERMINOWANE"
    assert item["pilne"] is True
    assert item["subjectType"] == "driving_lesson"
    assert item["subjectUuid"] == str(lesson.uuid)
    assert item["student"]["uuid"] == str(lesson.enrollment.user.uuid)
    assert item["owner"]["membershipUuid"] == str(lesson.instructor.user.uuid)

    lesson.status = DrivingLessonStatus.COMPLETED
    lesson.save(update_fields=["status", "updated_at"])

    response = _inbox(client, school)
    assert all(row["eventType"] != "LESSON_REQUIRES_SETTLEMENT" for row in response.data["items"])


def test_lesson_requires_settlement_handles_missing_instructor():
    school = create_school("OSK Rozliczenia Bez Instruktora")
    manager, _ = _make_manager(school)
    _create_lesson(
        school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at=timezone.now() - timedelta(hours=1),
        with_instructor=False,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    item = _item(response, "LESSON_REQUIRES_SETTLEMENT")
    assert item["student"] is not None
    assert item["instructor"] is None
    assert item["owner"] is None


def test_lesson_requires_settlement_hidden_without_permission():
    school = create_school("OSK Rozliczenia Bez Uprawnien")
    manager, _ = _make_manager(school)
    _create_lesson(
        school, status=DrivingLessonStatus.SCHEDULED, ends_at=timezone.now() - timedelta(hours=1)
    )
    user = create_user("inbox-no-settlement-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "LESSON_REQUIRES_SETTLEMENT" for row in response.data["items"])


def _create_exam(school, *, status, scheduled_at):
    student = create_user(f"exam-student-{CourseExam.objects.count()}@example.com")
    instructor_user = create_user(f"exam-instructor-{CourseExam.objects.count()}@example.com")
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=5),
        assigned_instructor=instructor,
    )
    return CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=status,
        scheduled_at=scheduled_at,
    )


def test_exam_upcoming_appears_and_vanishes_once_passed():
    school = create_school("OSK Egzaminy")
    manager, _ = _make_manager(school)
    exam = _create_exam(
        school, status=CourseExamStatus.SCHEDULED, scheduled_at=timezone.now() + timedelta(days=2)
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    item = _item(response, "EXAM_UPCOMING")
    assert item["subjectType"] == "course_exam"
    assert item["subjectUuid"] == str(exam.uuid)
    assert item["student"]["uuid"] == str(exam.enrollment.user.uuid)
    assert item["owner"]["membershipUuid"] == str(exam.enrollment.assigned_instructor.user.uuid)

    exam.status = CourseExamStatus.PASSED
    exam.save(update_fields=["status", "updated_at"])

    response = _inbox(client, school)
    assert all(row["eventType"] != "EXAM_UPCOMING" for row in response.data["items"])


def test_exam_upcoming_hidden_without_permission():
    school = create_school("OSK Egzaminy Bez Uprawnien")
    manager, _ = _make_manager(school)
    _create_exam(
        school, status=CourseExamStatus.SCHEDULED, scheduled_at=timezone.now() + timedelta(days=2)
    )
    user = create_user("inbox-no-exam-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "EXAM_UPCOMING" for row in response.data["items"])


def _create_vehicle(school, *, inspection_valid_until=None, insurance_valid_until=None):
    category = LicenseCategory.objects.get(code="B")
    return SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Skoda",
        model="Fabia",
        year=2024,
        inspection_valid_until=inspection_valid_until,
        insurance_valid_until=insurance_valid_until,
    )


def test_vehicle_document_expiring_emits_two_items_for_both_dates():
    school = create_school("OSK Pojazdy Dwa Dokumenty")
    manager, _ = _make_manager(school)
    today = timezone.localdate()
    vehicle = _create_vehicle(
        school,
        inspection_valid_until=today - timedelta(days=1),
        insurance_valid_until=today + timedelta(days=10),
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    vehicle_items = [
        row for row in response.data["items"] if row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    ]
    assert len(vehicle_items) == 2
    ids = {row["id"] for row in vehicle_items}
    assert ids == {
        f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:inspection",
        f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:insurance",
    }
    inspection_item = next(row for row in vehicle_items if row["id"].endswith("inspection"))
    assert inspection_item["bucket"] == "PRZETERMINOWANE"
    assert inspection_item["owner"] is None
    assert inspection_item["stateSince"] is None


def test_vehicle_document_expiring_emits_one_item_for_single_date():
    school = create_school("OSK Pojazdy Jeden Dokument")
    manager, _ = _make_manager(school)
    _create_vehicle(
        school,
        inspection_valid_until=timezone.localdate() + timedelta(days=5),
        insurance_valid_until=None,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)

    vehicle_items = [
        row for row in response.data["items"] if row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    ]
    assert len(vehicle_items) == 1
    assert vehicle_items[0]["id"].endswith("inspection")


def test_vehicle_document_expiring_disappears_once_date_cleared():
    # A far-future renewal date still qualifies (shown in the "pozniej" bucket
    # per the bucket engine's no-actionability-window rule); only clearing the
    # date entirely removes the item.
    school = create_school("OSK Pojazdy Odnowione")
    manager, _ = _make_manager(school)
    vehicle = _create_vehicle(
        school, inspection_valid_until=timezone.localdate() - timedelta(days=1)
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, school)
    assert any(row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING" for row in response.data["items"])

    vehicle.inspection_valid_until = None
    vehicle.save(update_fields=["inspection_valid_until"])

    response = _inbox(client, school)
    assert all(row["eventType"] != "VEHICLE_DOCUMENT_EXPIRING" for row in response.data["items"])


def test_vehicle_document_expiring_hidden_without_permission():
    school = create_school("OSK Pojazdy Bez Uprawnien")
    manager, _ = _make_manager(school)
    _create_vehicle(school, inspection_valid_until=timezone.localdate() - timedelta(days=1))
    user = create_user("inbox-no-vehicle-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "VEHICLE_DOCUMENT_EXPIRING" for row in response.data["items"])


def test_operations_inbox_excludes_inactive_membership():
    school = create_school("OSK Nieaktywna Skrzynka")
    user = create_user("inbox-inactive@example.com")
    membership = SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 404
    assert membership.status == SchoolStaffMembershipStatus.SUSPENDED
