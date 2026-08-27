"""Aggregated per-enrollment lesson documentation card (SCH-DOC-001/DOC-002).

Covers the selector + presenter + serializer + endpoint that back the aggregated
"card of conducted lessons", including the authoritative completeness validator
wired in DOC-002 slice 2/2. No print view (DOC-003) is covered here.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    LessonOfficialEntry,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    ensure_lesson_completion_documentation,
    request_lesson_entry_amendment,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)
from tests.schools.lessons.test_driving_hour_balances import create_standalone_balance_fixture

pytestmark = pytest.mark.django_db


def _card_url(school, enrollment):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/"
        f"students/{enrollment.uuid}/documentation-card/"
    )


def _complete(lesson, user, *, topic_blank=False, kilometers=None, sign=False):
    lesson.status = "COMPLETED"
    lesson.completion_note = "Test."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=user
    )
    update_fields = []
    if topic_blank:
        official_entry.official_topic = ""
        update_fields.append("official_topic")
    if kilometers is not None:
        official_entry.kilometers = kilometers
        update_fields.append("kilometers")
    if sign:
        official_entry.instructor_signed_at = lesson.ends_at
        official_entry.instructor_signature_method = "SESSION_CONFIRMATION"
        official_entry.student_signed_at = lesson.ends_at
        official_entry.student_signature_method = "PAPER"
        update_fields += [
            "instructor_signed_at",
            "instructor_signature_method",
            "student_signed_at",
            "student_signature_method",
        ]
    if update_fields:
        official_entry.save(update_fields=[*update_fields, "updated_at"])
    return official_entry


def _make_ready(school, instructor, vehicle):
    """Fill in the header/vehicle/instructor data the validator requires."""

    school.registry_number = "OSK/123/2026"
    school.registry_authority = "Starosta Krakowski"
    school.save(update_fields=["registry_number", "registry_authority"])
    instructor.instructor_record_number = "INS-0099"
    instructor.save(update_fields=["instructor_record_number"])
    vehicle.registration_number = "KR12345"
    vehicle.save(update_fields=["registration_number"])


def _add_lesson(*, enrollment, school, instructor, vehicle, days_ahead, practice_units="2.00"):
    starts_at = get_next_available_lesson_start(days_ahead)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=LicenseCategory.objects.get(code="B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at.replace(hour=starts_at.hour + 1),
        practice_units=Decimal(practice_units),
    )


def _authorized_manager_client(school):
    manager = create_user(f"doc-card-manager-{school.pk}@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)
    return client, manager


def _create_other_school_fixture():
    """Independent lesson fixture (distinct emails/school) for cross-school tests."""
    student = create_user(
        "doc-card-other-school-student@example.com",
        first_name="Ola",
        last_name="Kursantka",
    )
    instructor_user = create_user(
        "doc-card-other-school-instructor@example.com",
        first_name="Bartek",
        last_name="Instruktor",
    )
    school = create_school("OSK Inna Szkoła")
    create_weekly_availability(school)
    category = get_category("B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=0,
        practice_required=30,
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    starts_at = get_next_available_lesson_start(3)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at.replace(hour=starts_at.hour + 1),
        practice_units=Decimal("2.00"),
    )
    return student, instructor_user, school, enrollment, instructor, lesson


def test_card_for_enrollment_without_completed_lessons_is_empty_and_incomplete():
    _student, _instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    client, _manager = _authorized_manager_client(school)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["items"] == []
    assert response.data["totals"]["entryCount"] == 0
    assert response.data["totals"]["totalDurationMinutes"] == 0
    assert response.data["totals"]["totalKilometers"] is None
    assert response.data["completeness"]["status"] == "blocked"
    issue_codes = {issue["code"] for issue in response.data["completeness"]["issues"]}
    assert "NO_OFFICIAL_ENTRIES" in issue_codes
    assert response.data["course"]["enrollmentUuid"] == str(enrollment.uuid)
    assert response.data["course"]["studentName"] == "Lena Kursantka"


def test_card_with_single_fully_documented_lesson_is_ready():
    _student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _make_ready(school, instructor, lesson.vehicle)
    lesson.start_location = "Plac manewrowy przy szkole"
    lesson.save(update_fields=["start_location"])
    client, manager = _authorized_manager_client(school)
    entry = _complete(lesson, manager, kilometers=Decimal("12.5"), sign=True)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["entryCount"] == 1
    assert response.data["totals"]["totalDurationMinutes"] == entry.duration_minutes
    assert response.data["totals"]["totalPracticeUnits"] == "2.00"
    assert response.data["totals"]["totalKilometers"] == "12.5"
    assert response.data["completeness"]["status"] == "ready"
    assert response.data["completeness"]["issues"] == []
    assert response.data["items"][0]["uuid"] == str(entry.uuid)
    assert response.data["items"][0]["startLocation"] == "Plac manewrowy przy szkole"


def test_card_item_start_location_defaults_to_blank_string_when_unset():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    client, manager = _authorized_manager_client(school)
    _complete(lesson, manager)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["items"][0]["startLocation"] == ""


def test_card_aggregates_multiple_instructors_and_vehicles_without_duplicates():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    client, manager = _authorized_manager_client(school)
    _complete(lesson, manager, kilometers=Decimal("10.0"), sign=True)

    other_instructor_user = create_user(
        "doc-card-other-instructor@example.com",
        first_name="Beata",
        last_name="Druga",
    )
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )
    other_vehicle = create_vehicle(
        school,
        LicenseCategory.objects.get(code="B"),
        brand="Skoda",
        model="Fabia",
        year=2024,
    )
    second_lesson = _add_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=other_vehicle,
        days_ahead=2,
    )
    _complete(second_lesson, manager, kilometers=Decimal("8.0"), sign=True)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["entryCount"] == 2
    assert response.data["totals"]["totalKilometers"] == "18.0"
    instructor_names = {item["instructorNameSnapshot"] for item in response.data["items"]}
    assert instructor_names == {"Adam Instruktor", "Beata Druga"}
    lesson_uuids = {item["uuid"] for item in response.data["items"]}
    assert len(lesson_uuids) == 2


def test_card_reflects_approved_amendment_without_double_counting_entry():
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    client, manager = _authorized_manager_client(school)
    _complete(lesson, instructor_user, kilometers=Decimal("5.0"), sign=True)

    membership = manager.school_staff_memberships.get(school=school)
    amendment = request_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": "kilometers",
            "newValue": "22.0",
            "reason": "Korekta po weryfikacji licznika.",
        },
        requested_by=manager,
    )
    approve_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["entryCount"] == 1
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["kilometers"] == "22.0"
    assert response.data["totals"]["totalKilometers"] == "22.0"


def test_card_completeness_is_blocked_when_signatures_and_kilometers_are_missing():
    _student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _make_ready(school, instructor, lesson.vehicle)
    client, manager = _authorized_manager_client(school)
    entry = _complete(lesson, manager, topic_blank=True)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["completeness"]["status"] == "blocked"
    issues_by_code = {issue["code"]: issue for issue in response.data["completeness"]["issues"]}
    assert issues_by_code.keys() == {
        "MISSING_INSTRUCTOR_SIGNATURE",
        "MISSING_STUDENT_SIGNATURE",
        "MISSING_KILOMETERS",
    }
    assert issues_by_code["MISSING_INSTRUCTOR_SIGNATURE"]["severity"] == "blocked"
    assert issues_by_code["MISSING_KILOMETERS"]["severity"] == "warning"
    assert issues_by_code["MISSING_KILOMETERS"]["recordType"] == "official_entry"
    assert issues_by_code["MISSING_KILOMETERS"]["recordId"] == str(entry.uuid)
    assert issues_by_code["MISSING_KILOMETERS"]["message"]


def test_card_completeness_is_warning_when_only_kilometers_are_missing():
    _student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _make_ready(school, instructor, lesson.vehicle)
    client, manager = _authorized_manager_client(school)
    _complete(lesson, manager, sign=True)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["completeness"]["status"] == "warning"
    codes = [issue["code"] for issue in response.data["completeness"]["issues"]]
    assert codes == ["MISSING_KILOMETERS"]


def test_card_completeness_is_blocked_when_completed_lesson_has_no_official_entry():
    _student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _make_ready(school, instructor, lesson.vehicle)
    client, manager = _authorized_manager_client(school)
    lesson.status = "COMPLETED"
    lesson.completion_note = "Test."
    lesson.completed_by = manager
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["completeness"]["status"] == "blocked"
    codes = {issue["code"] for issue in response.data["completeness"]["issues"]}
    assert "LESSON_WITHOUT_OFFICIAL_ENTRY" in codes


def test_card_includes_a_matched_package_lesson_alongside_course_lessons():
    """QA-DATA-007: a driving-hour-balance lesson matched to the open
    enrollment (same student, school and category) must count on the card,
    the same as a course-linked lesson."""
    manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        practice_done=Decimal("0.00"),
        practice_required=Decimal("30.00"),
    )
    starts_at = get_next_available_lesson_start(2)
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )
    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    client = authenticated_client(manager)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["entryCount"] == 1
    assert response.data["totals"]["totalPracticeUnits"] == "2.00"
    entry = LessonOfficialEntry.objects.get(lesson=lesson)
    assert entry.enrollment_id == enrollment.id


def test_card_reconciled_is_true_when_the_entry_sum_matches_practice_done():
    """D5 (QA-DATA-003): the card flags whether the record book's sum and the
    course's `practice_done` counter agree."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    enrollment.practice_done = Decimal("0.00")
    enrollment.save(update_fields=["practice_done"])
    manager = create_user("doc-card-reconciled-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    lesson.complete(completed_by=manager, completion_note="Test.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    client = authenticated_client(manager)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["totalPracticeUnits"] == "2.00"
    assert response.data["course"]["practiceDone"] == "2.00"
    assert response.data["totals"]["practiceHoursReconciled"] is True


def test_card_reconciled_is_false_when_a_completed_lesson_has_no_official_entry():
    """D5: the credit already landed on `practice_done` via `.complete()`, but
    the record book has no entry yet for it - a normal in-progress state that
    the card must name, not hide behind a single number."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    enrollment.practice_done = Decimal("0.00")
    enrollment.save(update_fields=["practice_done"])
    manager = create_user("doc-card-not-reconciled-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    lesson.complete(completed_by=manager, completion_note="Test.")
    client = authenticated_client(manager)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["totals"]["totalPracticeUnits"] == "0.00"
    assert response.data["course"]["practiceDone"] == "2.00"
    assert response.data["totals"]["practiceHoursReconciled"] is False


def test_card_denies_user_without_lesson_documentation_permission():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("doc-card-setup-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete(lesson, manager)

    office_user = create_user("doc-card-no-permission@example.com")
    create_membership(office_user, school, EMPTY_WORK_PERMISSIONS, position="Biuro")

    client = authenticated_client(office_user)
    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 403


def _membership_client(school, *, permissions, email):
    user = create_user(email)
    membership = create_membership(
        user,
        school,
        permissions,
        position="Instruktor",
        categories=["B"],
    )
    client = authenticated_client(user)
    return client, membership


def test_card_allows_instructor_who_teaches_the_enrollment():
    # SEC-04: a teach-only instructor may open the aggregate card for a student
    # whose lesson they teach, the enrollment lift of the own-lessons scope.
    _student, instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["course"]["enrollmentUuid"] == str(enrollment.uuid)


def test_card_denies_instructor_who_does_not_teach_the_enrollment():
    # SEC-04: a teach-only instructor with no lesson in this enrollment is denied
    # (403), not handed another student's whole documentation, matching the
    # per-lesson own-lessons scope of can_view_lesson_documentation.
    _student, _instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    client, _membership = _membership_client(
        school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        email="doc-card-foreign-instructor@example.com",
    )

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 403


def test_card_allows_office_documentation_viewer_for_any_enrollment():
    # SEC-04 parity: an office role (canViewLessonDocumentation, no teaching) reads
    # every enrollment's card, exactly as it reads any single lesson's docs.
    _student, _instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    client, _membership = _membership_client(
        school,
        permissions={**EMPTY_WORK_PERMISSIONS, "canViewLessonDocumentation": True},
        email="doc-card-office-viewer@example.com",
    )

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200


def test_card_shows_whole_course_to_instructor_who_teaches_any_lesson():
    # SEC-04 owner decision (2026-07-20): teaching >=1 lesson of a multi-instructor
    # enrollment grants the FULL aggregate card, INCLUDING co-instructors' entries.
    # The card is a whole-course export-readiness view, deliberately not scoped to
    # the requesting instructor's own lessons. Locks that decision against drift.
    _student, teaching_user, school, enrollment, _teacher, lesson = create_lesson_fixture()
    manager = create_user("doc-card-whole-course-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete(lesson, manager, sign=True)  # lesson taught by the fixture instructor

    other_instructor = create_membership(
        create_user("doc-card-whole-course-other@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )
    other_vehicle = create_vehicle(
        school,
        LicenseCategory.objects.get(code="B"),
        brand="Skoda",
        model="Fabia",
        year=2024,
    )
    second_lesson = _add_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=other_vehicle,
        days_ahead=2,
    )
    _complete(second_lesson, manager, sign=True)  # taught by the OTHER instructor

    client = APIClient()
    client.force_authenticate(user=teaching_user)  # teaches only the first lesson
    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    # Sees BOTH entries, including the co-instructor's, the whole-course aggregate.
    assert response.data["totals"]["entryCount"] == 2


@pytest.mark.parametrize(
    "non_completed_status",
    [
        DrivingLessonStatus.CANCELLED,
        DrivingLessonStatus.EXPIRED,
        DrivingLessonStatus.NO_SHOW,
    ],
)
def test_card_excludes_cancelled_expired_and_no_show_lessons_even_with_stray_entry(
    non_completed_status,
):
    """A lesson that never actually happened must never look "conducted" on the card.

    ``ensure_lesson_completion_documentation`` is only invoked by the completion
    flow, but this proves the read model itself defends against a stray
    ``LessonOfficialEntry`` linked to a non-completed lesson (e.g. legacy or
    inconsistent data), not merely against the normal call path never producing
    one.
    """

    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    client, manager = _authorized_manager_client(school)

    lesson.status = non_completed_status
    lesson.save(update_fields=["status", "updated_at"])
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)

    response = client.get(_card_url(school, enrollment))

    assert response.status_code == 200
    assert response.data["items"] == []
    assert response.data["totals"]["entryCount"] == 0
    assert response.data["totals"]["totalDurationMinutes"] == 0
    assert response.data["totals"]["totalPracticeUnits"] == "0.00"
    assert response.data["totals"]["totalKilometers"] is None
    assert response.data["completeness"]["status"] == "blocked"
    issue_codes = {issue["code"] for issue in response.data["completeness"]["issues"]}
    assert "NO_OFFICIAL_ENTRIES" in issue_codes


def test_card_returns_404_for_enrollment_from_another_school():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("doc-card-owner-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete(lesson, manager)

    (
        _other_student,
        _other_instructor_user,
        other_school,
        _other_enrollment,
        _other_instructor,
        _other_lesson,
    ) = _create_other_school_fixture()
    outsider = create_user("doc-card-outsider-manager@example.com")
    create_membership(outsider, other_school, MANAGER_WORK_PERMISSIONS)

    client = authenticated_client(outsider)
    response = client.get(_card_url(other_school, enrollment))

    assert response.status_code == 404
