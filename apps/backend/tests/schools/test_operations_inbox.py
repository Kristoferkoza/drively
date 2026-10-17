import itertools
from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    OperationsInboxEventType,
    SchoolStaffDataScope,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.selectors.operations_inbox import PROVIDERS
from apps.schools.selectors.operations_inbox_items import bucket_for_due_at
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
)
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db


def _make_manager(school):
    manager = create_user(f"inbox-manager-{school.pk}@example.com")
    return manager, create_membership(
        manager,
        school,
        MANAGER_WORK_PERMISSIONS,
    )


def _inbox(client, school):
    return client.get(f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/")


def _item(response, event_type):
    return next(item for item in response.data["items"] if item["eventType"] == event_type)


def _item_by_id(response, item_id):
    return next(item for item in response.data["items"] if item["id"] == item_id)


def test_lesson_documentation_missing_appears_and_vanishes_when_resolved():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    manager, _ = _make_manager(entry.school)
    client = authenticated_client(manager)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    item = _item(response, "LESSON_DOCUMENTATION_MISSING")
    assert item["bucket"] == "OVERDUE"
    assert item["urgent"] is True
    assert item["subjectType"] == "lesson_official_entry"
    assert item["subjectUuid"] == str(entry.uuid)
    assert item["student"]["uuid"] == str(entry.enrollment.user.uuid)
    assert item["instructor"]["uuid"] == str(entry.lesson.instructor.user.uuid)
    assert item["owner"]["membershipUuid"] == str(entry.lesson.instructor.user.uuid)

    entry.status = LessonOfficialEntryStatus.SIGNED
    entry.save(update_fields=["status", "updated_at"])

    response = _inbox(client, entry.school)
    assert all(row["eventType"] != "LESSON_DOCUMENTATION_MISSING" for row in response.data["items"])


_scope_entry_counter = itertools.count(1)


def _draft_entry_in_school(school):
    """A DRAFT LessonOfficialEntry in *school* with its own instructor, so two
    entries can share one school for scoped inbox tests."""
    n = next(_scope_entry_counter)
    student = create_user(
        f"inbox-scope-student-{n}@example.com", first_name="Lena", last_name=f"K{n}"
    )
    instructor_user = create_user(
        f"inbox-scope-instr-{n}@example.com", first_name="Adam", last_name=f"I{n}"
    )
    category = LicenseCategory.objects.get(code="B")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    now = timezone.now()
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=now - timedelta(hours=200),
        ends_at=now - timedelta(hours=199),
        practice_units=2,
    )
    lesson.status = "COMPLETED"
    lesson.completed_by = instructor_user
    lesson.completed_at = lesson.ends_at
    lesson.save(update_fields=["status", "completed_by", "completed_at", "updated_at"])
    entry, _ = ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor_user)
    if entry.status != LessonOfficialEntryStatus.DRAFT:
        entry.status = LessonOfficialEntryStatus.DRAFT
        entry.save(update_fields=["status", "updated_at"])
    return entry, instructor


def test_operations_inbox_documentation_scoped_to_own_lessons_for_instructor():
    """The twin case: a teach-only member (even granted canViewStaff to open the
    inbox) sees only their own lessons' documentation items, not the school's PII."""
    school = create_school("OSK Inbox Scope")
    entry_a, instructor_a = _draft_entry_in_school(school)
    _draft_entry_in_school(school)  # another instructor's outstanding entry

    instructor_a.permissions = {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True}
    instructor_a.save(update_fields=["permissions", "updated_at"])

    client = authenticated_client(instructor_a.user)
    response = _inbox(client, school)

    assert response.status_code == 200
    doc_items = [
        item
        for item in response.data["items"]
        if item["eventType"] == "LESSON_DOCUMENTATION_MISSING"
    ]
    assert len(doc_items) == 1
    assert doc_items[0]["subjectUuid"] == str(entry_a.uuid)


def test_lesson_signature_missing_uses_instructor_overdue_bucket():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    manager, _ = _make_manager(entry.school)
    client = authenticated_client(manager)

    response = _inbox(client, entry.school)

    item = _item(response, "LESSON_SIGNATURE_MISSING")
    assert item["bucket"] == "TODAY"
    assert item["urgent"] is True
    # "Uzupełnij podpis" opens this lesson's documentation, not the general list.
    assert item["lessonUuid"] == str(entry.lesson.uuid)


def test_documentation_items_hidden_without_permission():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    user = create_user("inbox-no-doc-access@example.com")
    create_membership(user, entry.school, {"canViewStaff": True})
    client = authenticated_client(user)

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
    client = authenticated_client(manager)

    response = _inbox(client, entry.school)

    counts = response.data["counts"]
    items = response.data["items"]
    assert counts["total"] == len(items)
    assert sum(entry["count"] for entry in counts["byBucket"]) == len(items)
    assert sum(entry["count"] for entry in counts["byType"]) == len(items)


def test_operations_inbox_requires_school_membership():
    user = create_user("inbox-outside@example.com")
    school = create_school("OSK Prywatna Skrzynka")
    client = authenticated_client(user)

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
    instructor_membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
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
    client = authenticated_client(manager)

    response = _inbox(client, school)

    expected_bucket, expected_pilne = bucket_for_due_at(expires_at, now=timezone.now())
    item = _item(response, "INSTRUCTOR_PROPOSAL_PENDING")
    assert item["bucket"] == expected_bucket
    assert item["urgent"] == expected_pilne
    assert item["urgent"] is True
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
    client = authenticated_client(manager)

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
    client = authenticated_client(manager)

    response = _inbox(client, school)

    assert all(row["eventType"] != "INSTRUCTOR_PROPOSAL_PENDING" for row in response.data["items"])


def test_instructor_proposal_pending_hidden_without_permission():
    school = create_school("OSK Propozycje Bez Uprawnien")
    manager, _ = _make_manager(school)
    _create_proposal(school, manager=manager, expires_at=timezone.now() + timedelta(days=1))
    user = create_user("inbox-no-proposal-access@example.com")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "INSTRUCTOR_PROPOSAL_PENDING" for row in response.data["items"])


def _create_lesson(school, *, status, ends_at, with_instructor=True):
    # DrivingLesson always requires exactly one of enrollment/driving_hour_balance
    # (see driving_lesson_single_source constraint), so enrollment stays required
    # here; only the instructor FK (SET_NULL) is exercised as nullable.
    category = LicenseCategory.objects.get(code="B")
    student = create_user(f"lesson-student-{DrivingLesson.objects.count()}@example.com")
    enrollment = create_enrollment(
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
        instructor = create_membership(
            instructor_user,
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
        )
    return create_driving_lesson(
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
    client = authenticated_client(manager)

    response = _inbox(client, school)

    item = _item(response, "LESSON_REQUIRES_SETTLEMENT")
    assert item["bucket"] == "OVERDUE"
    assert item["urgent"] is True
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
    client = authenticated_client(manager)

    response = _inbox(client, school)

    item = _item(response, "LESSON_REQUIRES_SETTLEMENT")
    assert item["student"] is not None
    assert item["instructor"] is None
    assert item["owner"] is None


def test_lesson_requires_settlement_hidden_without_permission():
    school = create_school("OSK Rozliczenia Bez Uprawnien")
    _manager, _ = _make_manager(school)
    _create_lesson(
        school, status=DrivingLessonStatus.SCHEDULED, ends_at=timezone.now() - timedelta(hours=1)
    )
    user = create_user("inbox-no-settlement-access@example.com")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "LESSON_REQUIRES_SETTLEMENT" for row in response.data["items"])


def _create_exam(school, *, status, scheduled_at):
    student = create_user(f"exam-student-{CourseExam.objects.count()}@example.com")
    instructor_user = create_user(f"exam-instructor-{CourseExam.objects.count()}@example.com")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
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
    client = authenticated_client(manager)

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
    _manager, _ = _make_manager(school)
    _create_exam(
        school, status=CourseExamStatus.SCHEDULED, scheduled_at=timezone.now() + timedelta(days=2)
    )
    user = create_user("inbox-no-exam-access@example.com")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "EXAM_UPCOMING" for row in response.data["items"])


def _create_vehicle(
    school,
    *,
    inspection_valid_until=None,
    insurance_valid_until=None,
    autocasco_valid_until=None,
    **extra,
):
    category = LicenseCategory.objects.get(code="B")
    return create_vehicle(
        school,
        category,
        brand="Skoda",
        model="Fabia",
        year=2024,
        inspection_valid_until=inspection_valid_until,
        insurance_valid_until=insurance_valid_until,
        autocasco_valid_until=autocasco_valid_until,
        **extra,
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
    client = authenticated_client(manager)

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
    assert inspection_item["bucket"] == "OVERDUE"
    assert inspection_item["owner"] is None
    assert inspection_item["stateSince"] is None
    assert inspection_item["vehicle"] == {
        "uuid": str(vehicle.uuid),
        "brand": "Skoda",
        "model": "Fabia",
        "registrationNumber": vehicle.registration_number,
    }


def test_vehicle_document_expiring_includes_autocasco():
    # Autocasco (AC) is an optional fleet deadline, but once set it
    # raises the same proactive alert as the mandatory inspection and OC dates.
    school = create_school("OSK Pojazdy Autocasco")
    manager, _ = _make_manager(school)
    today = timezone.localdate()
    vehicle = _create_vehicle(
        school,
        autocasco_valid_until=today - timedelta(days=2),
    )
    client = authenticated_client(manager)

    response = _inbox(client, school)

    items_by_id = {
        row["id"]: row
        for row in response.data["items"]
        if row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    }
    item = items_by_id[f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:autocasco"]
    assert item["title"] == "Kończy się ważność autocasco (AC)"
    assert item["bucket"] == "OVERDUE"


def test_a_vehicle_without_an_oc_date_gets_a_missing_date_case():
    school = create_school("OSK Pojazdy Jeden Dokument")
    manager, _ = _make_manager(school)
    vehicle = _create_vehicle(
        school,
        inspection_valid_until=timezone.localdate() + timedelta(days=5),
        insurance_valid_until=None,
    )
    client = authenticated_client(manager)

    response = _inbox(client, school)

    items_by_id = {
        row["id"]: row
        for row in response.data["items"]
        if row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    }
    assert set(items_by_id) == {
        f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:inspection",
        f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:insurance",
    }
    missing = items_by_id[f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:insurance"]
    assert missing["title"] == "Brak daty OC"
    assert missing["dueAt"] is None
    assert missing["bucket"] == "LATER"
    assert missing["urgent"] is False


def test_clearing_an_inspection_date_turns_it_into_a_missing_date_case():
    # A far-future renewal date still qualifies (shown in the "later" bucket
    # per the bucket engine's no-actionability-window rule); a cleared one asks for the date.
    school = create_school("OSK Pojazdy Odnowione")
    manager, _ = _make_manager(school)
    vehicle = _create_vehicle(
        school,
        inspection_valid_until=timezone.localdate() - timedelta(days=1),
        insurance_valid_until=timezone.localdate() + timedelta(days=200),
    )
    client = authenticated_client(manager)
    inspection_id = f"VEHICLE_DOCUMENT_EXPIRING:{vehicle.uuid}:inspection"

    response = _inbox(client, school)
    assert _item_by_id(response, inspection_id)["bucket"] == "OVERDUE"

    vehicle.inspection_valid_until = None
    vehicle.save(update_fields=["inspection_valid_until"])

    item = _item_by_id(_inbox(client, school), inspection_id)
    assert item["title"] == "Brak daty przeglądu"
    assert item["dueAt"] is None
    # Autocasco is optional, so its missing date never becomes a case.
    assert not any(row["id"].endswith(":autocasco") for row in _inbox(client, school).data["items"])


def test_vehicle_document_expiring_identifies_which_vehicle():
    # Two vehicles due on the exact same date produce two rows
    # with an identical title and dueAt; only the vehicle field tells them apart.
    school = create_school("OSK Dwa Pojazdy Ten Sam Termin")
    manager, _ = _make_manager(school)
    category = LicenseCategory.objects.get(code="B")
    same_due_date = timezone.localdate() + timedelta(days=30)
    first = create_vehicle(
        school,
        category,
        brand="Skoda",
        model="Fabia",
        registration_number="WA12345",
        insurance_valid_until=same_due_date,
    )
    second = create_vehicle(
        school,
        category,
        brand="Toyota",
        model="Yaris",
        registration_number="WA67890",
        insurance_valid_until=same_due_date,
    )
    client = authenticated_client(manager)

    response = _inbox(client, school)

    vehicle_items = {
        row["vehicle"]["uuid"]: row
        for row in response.data["items"]
        if row["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    }
    assert vehicle_items[str(first.uuid)]["title"] == vehicle_items[str(second.uuid)]["title"]
    assert vehicle_items[str(first.uuid)]["dueAt"] == vehicle_items[str(second.uuid)]["dueAt"]
    assert vehicle_items[str(first.uuid)]["vehicle"] == {
        "uuid": str(first.uuid),
        "brand": "Skoda",
        "model": "Fabia",
        "registrationNumber": "WA12345",
    }
    assert vehicle_items[str(second.uuid)]["vehicle"] == {
        "uuid": str(second.uuid),
        "brand": "Toyota",
        "model": "Yaris",
        "registrationNumber": "WA67890",
    }


def test_vehicle_document_expiring_hidden_without_permission():
    school = create_school("OSK Pojazdy Bez Uprawnien")
    _manager, _ = _make_manager(school)
    _create_vehicle(school, inspection_valid_until=timezone.localdate() - timedelta(days=1))
    user = create_user("inbox-no-vehicle-access@example.com")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = _inbox(client, school)

    assert response.status_code == 200
    assert all(row["eventType"] != "VEHICLE_DOCUMENT_EXPIRING" for row in response.data["items"])


def test_operations_inbox_excludes_inactive_membership():
    school = create_school("OSK Nieaktywna Skrzynka")
    user = create_user("inbox-inactive@example.com")
    membership = create_membership(
        user,
        school,
        MANAGER_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    client = authenticated_client(user)

    response = _inbox(client, school)

    assert response.status_code == 404
    assert membership.status == SchoolStaffMembershipStatus.SUSPENDED


def test_staff_certificate_expiring_appears_and_disappears():
    """An instructor may not teach the day their medical exam or
    licence lapses, and a school that hears it from an inspection hears it too
    late. An empty date means "not tracked", never "expired"."""
    school = create_school("OSK Waznosci Kadry")
    manager, _ = _make_manager(school)
    instructor_user = create_user("kad01-instructor@example.com")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        medical_exam_valid_until=timezone.localdate() + timedelta(days=10),
    )
    client = authenticated_client(manager)

    response = _inbox(client, school)
    items = [
        row for row in response.data["items"] if row["eventType"] == "STAFF_CERTIFICATE_EXPIRING"
    ]
    assert len(items) == 1
    assert items[0]["title"] == "Kończy się ważność badań lekarskich"
    assert items[0]["instructor"]["uuid"] == str(instructor_user.uuid)

    instructor.medical_exam_valid_until = None
    instructor.save(update_fields=["medical_exam_valid_until"])

    cleared = _inbox(client, school)
    assert all(row["eventType"] != "STAFF_CERTIFICATE_EXPIRING" for row in cleared.data["items"])


def test_staff_certificates_need_the_staff_capability():
    """Checked at the provider rather than through the API: the inbox route
    already requires staff:view, so every caller reaching it holds the
    capability. This gate is what keeps that true if the route ever widens."""
    school = create_school("OSK Waznosci Bez Kadry")
    membership = create_membership(
        create_user("kad01-no-staff@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        medical_exam_valid_until=timezone.localdate() + timedelta(days=5),
    )

    permission_check, provider = PROVIDERS[OperationsInboxEventType.STAFF_CERTIFICATE_EXPIRING]

    assert permission_check(membership) is False
    # The provider itself still finds the date; the gate is what withholds it.
    assert provider(membership, now=timezone.now())


def test_staff_certificates_are_scoped_like_the_staff_list():
    """An instructor holding `canViewStaff` by hand must not gain
    every colleague's certificate expiry dates.
    """
    school = create_school("OSK Waznosci Scope")
    instructor_with_view = create_membership(
        create_user("kad01-scoped-viewer@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True},
    )
    create_membership(
        create_user("kad01-scoped-colleague@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        medical_exam_valid_until=timezone.localdate() + timedelta(days=5),
    )
    client = authenticated_client(instructor_with_view.user)

    response = _inbox(client, school)

    items = [
        row for row in response.data["items"] if row["eventType"] == "STAFF_CERTIFICATE_EXPIRING"
    ]
    assert items == []


def test_a_student_waiting_for_an_instructor_reaches_the_inbox_with_their_choice():
    """The row has to name the preferred instructor, or the quick
    action would have nobody to assign in one click."""
    school = create_school("OSK Skrzynka Oczekujacy")
    manager, _membership = _make_manager(school)
    client = authenticated_client(manager)

    instructor_user = create_user(
        "inbox-waiting-instructor@example.com",
        first_name="Ola",
        last_name="Instruktorka",
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    enrollment = create_enrollment(
        user=create_user("inbox-waiting-student@example.com", last_name="Czekajacy"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        preferred_instructor=instructor,
    )

    item = _item(
        _inbox(client, school),
        OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR,
    )

    assert item["subjectUuid"] == str(enrollment.uuid)
    assert item["student"]["name"].endswith("Czekajacy")
    assert item["instructor"]["uuid"] == str(instructor_user.uuid)
    # Waiting starts the day the course did, and two days later it is late.
    assert item["stateSince"].startswith("2026-01-10")
    assert item["dueAt"].startswith("2026-01-12")


def test_the_waiting_row_vanishes_once_someone_teaches_the_student():
    school = create_school("OSK Skrzynka Przypisany")
    manager, _membership = _make_manager(school)
    client = authenticated_client(manager)

    instructor = create_membership(
        create_user("inbox-assigned-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    enrollment = create_enrollment(
        user=create_user("inbox-assigned-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    before = _inbox(client, school).data["items"]
    assert any(
        entry["eventType"] == OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR
        for entry in before
    )

    enrollment.assigned_instructor = instructor
    enrollment.save(update_fields=["assigned_instructor"])

    after = _inbox(client, school).data["items"]
    assert not any(
        entry["eventType"] == OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR
        for entry in after
    )


def test_waiting_students_are_out_of_reach_for_staff_who_cannot_manage_them():
    school = create_school("OSK Skrzynka Uprawnienia")
    create_enrollment(
        user=create_user("inbox-hidden-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    instructor_user = create_user("inbox-hidden-instructor@example.com")
    create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    client = authenticated_client(instructor_user)

    response = _inbox(client, school)

    # Refusal, not an empty inbox: 'no access' and 'nothing to do' are different
    # answers, and the panel must not confuse them.
    assert response.status_code == 403


def test_an_assigned_student_without_a_first_lesson_reaches_the_inbox():
    """Practice that never started is an operational case."""
    school = create_school("OSK Skrzynka Pierwsza Jazda")
    manager, _membership = _make_manager(school)
    client = authenticated_client(manager)

    instructor = create_membership(
        create_user(
            "inbox-first-lesson-instructor@example.com",
            first_name="Adam",
            last_name="Prowadzacy",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    assigned_at = timezone.now() - timedelta(days=9)
    enrollment = create_enrollment(
        user=create_user("inbox-first-lesson-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
        assigned_instructor_at=assigned_at,
        last_lesson_at=None,
    )

    item = _item(
        _inbox(client, school),
        OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON,
    )

    assert item["subjectUuid"] == str(enrollment.uuid)
    assert item["instructor"]["name"] == "Adam Prowadzacy"
    # The clock runs from the assignment, three days to plan the first lesson.
    # Both sides in Europe/Warsaw, since the response renders the local zone.
    assert item["stateSince"].startswith(timezone.localdate(assigned_at).isoformat())
    due_date = timezone.localdate(assigned_at + timedelta(days=3))
    assert item["dueAt"].startswith(due_date.isoformat())


def test_a_student_still_waiting_for_an_instructor_is_only_one_case():
    """Two rows for one problem would double-count the office's work."""
    school = create_school("OSK Skrzynka Bez Dublowania")
    manager, _membership = _make_manager(school)
    client = authenticated_client(manager)

    create_enrollment(
        user=create_user("inbox-single-case-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    items = _inbox(client, school).data["items"]
    types = [entry["eventType"] for entry in items]

    assert OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR in types
    assert OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON not in types


def test_student_medical_certificate_expiring_appears_and_disappears():
    """Mirrors `test_staff_certificate_expiring_appears_and_disappears`
    for the candidate's own medical certificate. An empty date means "not
    tracked", never "expired"."""
    school = create_school("OSK Waznosci Kursantow")
    manager, _ = _make_manager(school)
    enrollment = create_enrollment(
        user=create_user("qawe031-student@example.com", last_name="Kandydatka"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    requirement_status = CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        medical_certificate_valid_until=timezone.localdate() + timedelta(days=10),
    )
    client = authenticated_client(manager)

    response = _inbox(client, school)
    items = [
        row
        for row in response.data["items"]
        if row["eventType"] == "STUDENT_MEDICAL_CERTIFICATE_EXPIRING"
    ]
    assert len(items) == 1
    assert items[0]["title"] == "Kończy się ważność orzeczenia lekarskiego"
    assert items[0]["student"]["uuid"] == str(enrollment.user.uuid)
    assert items[0]["enrollmentUuid"] == str(enrollment.uuid)

    requirement_status.medical_certificate_valid_until = None
    requirement_status.save(update_fields=["medical_certificate_valid_until"])

    cleared = _inbox(client, school)
    assert all(
        row["eventType"] != "STUDENT_MEDICAL_CERTIFICATE_EXPIRING" for row in cleared.data["items"]
    )


def test_student_medical_certificates_need_the_students_capability():
    """Checked at the provider rather than the API: the route already requires
    `students:view`, and this gate keeps it true if the route widens.
    """
    school = create_school("OSK Waznosci Kursantow Bez Uprawnien")
    # School-wide scope without the student permission, so the provider finds the row
    # and must withhold it for the gate's sake alone.
    membership = create_membership(
        create_user("qawe031-no-students-view@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = create_enrollment(
        user=create_user("qawe031-no-view-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        medical_certificate_valid_until=timezone.localdate() + timedelta(days=5),
    )

    permission_check, provider = PROVIDERS[
        OperationsInboxEventType.STUDENT_MEDICAL_CERTIFICATE_EXPIRING
    ]

    assert permission_check(membership) is False
    # The provider itself still finds the date; the gate is what withholds it.
    assert provider(membership, now=timezone.now())


def test_student_medical_certificates_are_scoped_like_the_student_list():
    """An instructor's `students:view` reaches only their assigned students, the scope
    `get_scoped_enrollment_ids` enforces elsewhere.
    """
    school = create_school("OSK Waznosci Kursantow Zasieg")
    own_instructor = create_membership(
        create_user("qawe031-own-instructor@example.com"),
        school,
        # `staff:view` only opens the inbox route itself
        # (`get_staff_list_membership`); the provider's own scope, not this
        # capability, is what is under test here.
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True},
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    other_instructor = create_membership(
        create_user("qawe031-other-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    own_enrollment = create_enrollment(
        user=create_user("qawe031-own-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=own_instructor,
    )
    CourseRequirementStatus.objects.create(
        enrollment=own_enrollment,
        medical_certificate_valid_until=timezone.localdate() + timedelta(days=5),
    )
    other_enrollment = create_enrollment(
        user=create_user("qawe031-other-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=other_instructor,
    )
    CourseRequirementStatus.objects.create(
        enrollment=other_enrollment,
        medical_certificate_valid_until=timezone.localdate() + timedelta(days=5),
    )
    client = authenticated_client(own_instructor.user)

    response = _inbox(client, school)

    items = [
        row
        for row in response.data["items"]
        if row["eventType"] == "STUDENT_MEDICAL_CERTIFICATE_EXPIRING"
    ]
    assert [item["enrollmentUuid"] for item in items] == [str(own_enrollment.uuid)]


def _pending_amendment(entry):
    return LessonEntryAmendment.objects.create(
        official_entry=entry,
        school=entry.school,
        lesson=entry.lesson,
        requested_by=entry.lesson.instructor.user,
        status=LessonEntryAmendmentStatus.PENDING,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="a" * 64,
        new_value="12.0",
        reason="Pomyłka w liczbie kilometrów.",
    )


def test_a_pending_correction_waits_in_the_inbox_until_someone_decides_it():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.SIGNED)
    amendment = _pending_amendment(entry)
    manager, _ = _make_manager(entry.school)
    client = authenticated_client(manager)

    item = _item(_inbox(client, entry.school), "LESSON_AMENDMENT_PENDING")

    assert item["subjectType"] == "driving_lesson"
    assert item["subjectUuid"] == str(entry.lesson.uuid)
    assert item["title"] == "Korekta wpisu do rozpatrzenia: Kilometry"

    amendment.status = LessonEntryAmendmentStatus.APPROVED
    amendment.save(update_fields=["status"])
    response = _inbox(client, entry.school)
    assert not [
        row for row in response.data["items"] if row["eventType"] == "LESSON_AMENDMENT_PENDING"
    ]


def test_a_pending_correction_is_shown_only_to_who_may_decide_it():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.SIGNED)
    _pending_amendment(entry)
    other_instructor = create_user("inbox-amendment-other-instructor@example.com")
    # canViewStaff opens the inbox for a teach-only member; deciding a correction
    # on somebody else's lesson is still not theirs.
    create_membership(
        other_instructor,
        entry.school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True},
    )
    client = authenticated_client(other_instructor)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    assert not [
        row for row in response.data["items"] if row["eventType"] == "LESSON_AMENDMENT_PENDING"
    ]


def test_a_card_waiting_only_for_the_learner_stays_urgent_today():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    entry.instructor_signed_at = now - timedelta(hours=79)
    entry.save(update_fields=["instructor_signed_at"])
    manager, _ = _make_manager(entry.school)

    item = _item(_inbox(authenticated_client(manager), entry.school), "LESSON_SIGNATURE_MISSING")

    assert item["bucket"] == "TODAY"
    assert item["urgent"] is True


def _vehicle_item_ids(client, school):
    response = _inbox(client, school)
    assert response.status_code == 200
    return {
        item["id"]
        for item in response.data["items"]
        if item["eventType"] == "VEHICLE_DOCUMENT_EXPIRING"
    }


def test_a_vehicle_in_service_with_a_lapsed_inspection_is_in_the_inbox():
    from apps.schools.models import SchoolVehicleStatus

    school = create_school("OSK Auto w serwisie")
    manager, _ = _make_manager(school)
    yesterday = timezone.localdate() - timedelta(days=1)
    in_service = _create_vehicle(
        school, inspection_valid_until=yesterday, status=SchoolVehicleStatus.SERVICE
    )
    retired = _create_vehicle(
        school,
        inspection_valid_until=yesterday,
        status=SchoolVehicleStatus.RETIRED,
    )

    ids = _vehicle_item_ids(authenticated_client(manager), school)

    assert f"VEHICLE_DOCUMENT_EXPIRING:{in_service.uuid}:inspection" in ids
    assert not any(str(retired.uuid) in item_id for item_id in ids)


def test_vehicle_documents_are_scoped_like_the_fleet_list():
    from apps.schools.models import Branch

    school = create_school("OSK Auta dwóch oddziałów")
    here = Branch.objects.create(school=school, name="Wola", is_default=False)
    there = Branch.objects.create(school=school, name="Mokotów", is_default=False)
    yesterday = timezone.localdate() - timedelta(days=1)
    ours = _create_vehicle(school, inspection_valid_until=yesterday, branch=here)
    theirs = _create_vehicle(
        school,
        inspection_valid_until=yesterday,
        branch=there,
    )
    branch_manager = create_user("inbox-branch-fleet@example.com")
    membership = create_membership(
        branch_manager,
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.set([here])
    school_manager, _ = _make_manager(school)

    branch_ids = _vehicle_item_ids(authenticated_client(branch_manager), school)
    school_ids = _vehicle_item_ids(authenticated_client(school_manager), school)

    assert f"VEHICLE_DOCUMENT_EXPIRING:{ours.uuid}:inspection" in branch_ids
    assert not any(str(theirs.uuid) in item_id for item_id in branch_ids)
    assert f"VEHICLE_DOCUMENT_EXPIRING:{theirs.uuid}:inspection" in school_ids
