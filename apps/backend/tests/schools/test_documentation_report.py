"""What paperwork is missing, and whose: a driven lesson with no row to notice, a course
counted ready for export too early, and a join fan-out inflating every count.
"""

from datetime import date, datetime, time, timedelta
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.schools.models import (
    Branch,
    DrivingLessonStatus,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.selectors.documentation_report import (
    DEFAULT_WINDOW_DAYS,
    build_documentation_report,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

# The wall clock, since the endpoint counts its window back from today;
# every fixture is relative to TODAY.
TODAY = timezone.localdate()
_counter = {"n": 0}


def _instructor(school, *, name="Jan"):
    _counter["n"] += 1
    return create_membership(
        create_user(f"doc-instr-{_counter['n']}@example.com", first_name=name),
        school,
        {"canViewStudents": True},
        categories=["B"],
    )


def _enroll(school, *, closed=False):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"doc-student-{_counter['n']}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="INACTIVE" if closed else "ACTIVE",
        started_at=date(2026, 1, 10),
        closed_at=timezone.now() if closed else None,
        practice_done=Decimal("10.00"),
        practice_required=Decimal("30.00"),
    )


def _lesson(school, enrollment, *, instructor=None, days_ago=5):
    starts = timezone.make_aware(datetime.combine(TODAY - timedelta(days=days_ago), time(9, 0)))
    return create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=get_category("B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=starts,
        ends_at=starts + timedelta(hours=2),
    )


def _entry(
    school,
    lesson,
    *,
    status=LessonOfficialEntryStatus.LOCKED,
    instructor_signed=True,
    student_signed=True,
):
    now = timezone.now()
    return LessonOfficialEntry.objects.create(
        lesson=lesson,
        school=school,
        enrollment=lesson.enrollment,
        category_snapshot="B",
        lesson_date=timezone.localtime(lesson.starts_at).date(),
        started_at=lesson.starts_at,
        ended_at=lesson.ends_at,
        duration_minutes=120,
        practice_units=Decimal("2.00"),
        kilometers=Decimal("30.00"),
        status=status,
        # What the card validator needs for a ready card; a test about a gap blanks one.
        vehicle_registration_snapshot="WA 12345",
        instructor_record_number_snapshot="00123",
        instructor_signed_at=now if instructor_signed else None,
        student_signed_at=now if student_signed else None,
        locked_at=now if status == LessonOfficialEntryStatus.LOCKED else None,
    )


@pytest.fixture
def school():
    school = create_school("OSK Dokumentacja")
    # The card header needs the registry data, and "ready for export" is the card's verdict.
    school.registry_number = "00012345"
    school.registry_authority = "Prezydent m.st. Warszawy"
    school.save(update_fields=["registry_number", "registry_authority"])
    return school


@pytest.fixture
def reader(school):
    """The report narrows by membership like every other surface;
    school-wide here, since these tests are about what it counts.
    """
    return create_membership(
        create_user("documentation-report-reader@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )


def test_a_driven_lesson_nobody_wrote_about_is_found(school, reader):
    """No entry exists, so it can only be found from the lesson side."""
    enrollment = _enroll(school)
    _lesson(school, enrollment, instructor=_instructor(school))

    report = build_documentation_report(reader, today=TODAY)

    assert report["lessonsWithoutEntryCount"] == 1
    assert len(report["lessonsWithoutEntry"]) == 1


def test_a_documented_lesson_is_not_reported_as_missing(school, reader):
    enrollment = _enroll(school)
    lesson = _lesson(school, enrollment, instructor=_instructor(school))
    _entry(school, lesson)

    assert build_documentation_report(reader, today=TODAY)["lessonsWithoutEntryCount"] == 0


def test_a_lesson_older_than_the_window_is_left_out(school, reader):
    enrollment = _enroll(school)
    _lesson(school, enrollment, days_ago=200)

    assert build_documentation_report(reader, today=TODAY)["lessonsWithoutEntryCount"] == 0
    assert (
        build_documentation_report(reader, window_days=365, today=TODAY)["lessonsWithoutEntryCount"]
        == 1
    )


def test_missing_signatures_are_split_by_whose_they_are(school, reader):
    """Chasing an instructor and chasing a student are different jobs."""
    enrollment = _enroll(school)
    instructor = _instructor(school)
    first = _lesson(school, enrollment, instructor=instructor, days_ago=5)
    second = _lesson(school, enrollment, instructor=instructor, days_ago=6)
    _entry(school, first, instructor_signed=False)
    _entry(school, second, student_signed=False)

    report = build_documentation_report(reader, today=TODAY)

    assert report["entriesWithoutSignatureCount"] == 2
    assert report["entriesWithoutInstructorSignature"] == 1
    assert report["entriesWithoutStudentSignature"] == 1


def test_a_legacy_entry_is_not_reported_as_unsigned(school, reader):
    """Historical rows were imported without signatures on purpose."""
    enrollment = _enroll(school)
    lesson = _lesson(school, enrollment)
    _entry(
        school,
        lesson,
        status=LessonOfficialEntryStatus.LEGACY_UNVERIFIED,
        instructor_signed=False,
        student_signed=False,
    )

    assert build_documentation_report(reader, today=TODAY)["entriesWithoutSignatureCount"] == 0


def test_a_closed_course_with_every_entry_locked_is_ready_for_export(school, reader):
    enrollment = _enroll(school, closed=True)
    for days in (5, 6):
        _entry(school, _lesson(school, enrollment, days_ago=days))

    ready = build_documentation_report(reader, today=TODAY)["coursesReadyForExport"]

    assert len(ready) == 1
    assert ready[0]["lessonCount"] == 2


def test_the_lesson_count_is_not_multiplied_by_the_join(school, reader):
    """The reach filter joins lessons too, so the count needs distinct=True to stay at three."""

    enrollment = _enroll(school, closed=True)
    for days in (5, 6, 7):
        _entry(school, _lesson(school, enrollment, days_ago=days))

    ready = build_documentation_report(reader, today=TODAY)["coursesReadyForExport"]

    assert ready[0]["lessonCount"] == 3


def _ready_course(school):
    enrollment = _enroll(school, closed=True)
    _entry(school, _lesson(school, enrollment, days_ago=5))
    return enrollment


def test_one_ready_course_among_blocked_ones_is_the_only_one_listed(school, reader):
    """The verdicts are read in one pass, so each course must still get its own."""
    ready = _ready_course(school)
    pending = _ready_course(school)
    entry = LessonOfficialEntry.objects.get(enrollment=pending)
    LessonEntryAmendment.objects.create(
        official_entry=entry,
        lesson=entry.lesson,
        school=school,
        status=LessonEntryAmendmentStatus.PENDING,
        reason="Korekta przebiegu",
    )
    driven_without_entry = _ready_course(school)
    _lesson(school, driven_without_entry, days_ago=6)

    listed = build_documentation_report(reader, today=TODAY)["coursesReadyForExport"]

    assert [row["enrollmentUuid"] for row in listed] == [str(ready.uuid)]


def _report_queries(reader):
    with CaptureQueriesContext(connection) as captured:
        build_documentation_report(reader, today=TODAY)
    return len(captured.captured_queries)


def test_the_export_check_costs_the_same_for_any_number_of_closed_courses(school, reader):
    """Every closed course without a certificate stays a candidate for good, so a
    query per course would make the report slower with each year of the school."""
    for _ in range(2):
        _ready_course(school)
    first = _report_queries(reader)

    for _ in range(4):
        _ready_course(school)
    second = _report_queries(reader)

    assert second <= first, f"{first} queries over 2 closed courses, {second} over 6"


def test_a_course_with_an_unsigned_entry_is_not_ready(school, reader):
    enrollment = _enroll(school, closed=True)
    _entry(school, _lesson(school, enrollment, days_ago=5))
    _entry(
        school,
        _lesson(school, enrollment, days_ago=6),
        status=LessonOfficialEntryStatus.DRAFT,
        student_signed=False,
    )

    assert build_documentation_report(reader, today=TODAY)["coursesReadyForExport"] == []


def test_a_locked_card_with_a_pending_amendment_is_not_ready_for_export(school, reader):
    """Every entry is locked, yet the card prints as a draft, and the report says the same."""
    enrollment = _enroll(school, closed=True)
    lesson = _lesson(school, enrollment, days_ago=5)
    entry = _entry(school, lesson)
    LessonEntryAmendment.objects.create(
        official_entry=entry,
        lesson=lesson,
        school=school,
        status=LessonEntryAmendmentStatus.PENDING,
        reason="Korekta przebiegu",
    )

    assert build_documentation_report(reader, today=TODAY)["coursesReadyForExport"] == []


def test_a_card_missing_the_school_registry_data_is_not_ready_for_export(school, reader):
    enrollment = _enroll(school, closed=True)
    _entry(school, _lesson(school, enrollment, days_ago=5))
    school.registry_authority = ""
    school.save(update_fields=["registry_authority"])

    assert build_documentation_report(reader, today=TODAY)["coursesReadyForExport"] == []


def test_a_course_still_running_is_not_ready_however_tidy_its_cards(school, reader):
    enrollment = _enroll(school)
    _entry(school, _lesson(school, enrollment, days_ago=5))

    assert build_documentation_report(reader, today=TODAY)["coursesReadyForExport"] == []


def test_a_course_already_certified_is_done_not_ready(school, reader):
    enrollment = _enroll(school, closed=True)
    _entry(school, _lesson(school, enrollment, days_ago=5))
    TrainingCompletionCertificate.objects.create(
        enrollment=enrollment,
        school=school,
        issued_at=timezone.now(),
    )

    report = build_documentation_report(reader, today=TODAY)

    assert report["coursesReadyForExport"] == []
    assert report["certificatesIssued"] == 1


def test_amendments_are_reported_by_state(school, reader):
    enrollment = _enroll(school)
    lesson = _lesson(school, enrollment)
    entry = _entry(school, lesson)
    for status in (
        LessonEntryAmendmentStatus.PENDING,
        LessonEntryAmendmentStatus.APPROVED,
        LessonEntryAmendmentStatus.APPROVED,
        LessonEntryAmendmentStatus.REJECTED,
    ):
        LessonEntryAmendment.objects.create(
            official_entry=entry,
            lesson=lesson,
            school=school,
            status=status,
            reason="Korekta",
        )

    amendments = build_documentation_report(reader, today=TODAY)["amendments"]

    assert amendments == {"total": 4, "pending": 1, "approved": 2, "rejected": 1}


def test_the_gap_is_attributed_to_the_instructor_who_drove(school, reader):
    """The spec asks for this and forbids publishing it, so it stays in the panel."""
    enrollment = _enroll(school)
    busy = _instructor(school, name="Anna")
    tidy = _instructor(school, name="Piotr")
    _lesson(school, enrollment, instructor=busy, days_ago=5)
    _lesson(school, enrollment, instructor=busy, days_ago=6)
    _entry(school, _lesson(school, enrollment, instructor=tidy, days_ago=7))

    gaps = build_documentation_report(reader, today=TODAY)["instructorGaps"]

    assert len(gaps) == 1
    assert gaps[0]["lessonsWithoutEntry"] == 2


def test_a_lesson_with_no_instructor_is_still_counted_somewhere(school, reader):
    """Otherwise the per-instructor rows would not add up to the total."""
    enrollment = _enroll(school)
    _lesson(school, enrollment, instructor=None)

    report = build_documentation_report(reader, today=TODAY)

    assert report["lessonsWithoutEntryCount"] == 1
    assert sum(row["lessonsWithoutEntry"] for row in report["instructorGaps"]) == 1


def test_the_export_state_the_product_cannot_record_is_named(school, reader):
    unmeasurable = build_documentation_report(reader, today=TODAY)["unmeasurable"]

    assert [row["metric"] for row in unmeasurable] == ["REVOKED_EXPORTS"]
    assert all(row["reason"] for row in unmeasurable)


def test_one_school_never_sees_another_schools_paperwork(school, reader):
    other = create_school("OSK Obok")
    _lesson(other, _enroll(other))
    other_reader = create_membership(
        create_user("documentation-report-other-reader@example.com"),
        other,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    assert build_documentation_report(reader, today=TODAY)["lessonsWithoutEntryCount"] == 0
    assert build_documentation_report(other_reader, today=TODAY)["lessonsWithoutEntryCount"] == 1


def test_the_endpoint_answers_for_a_reader_of_documents(school, reader):
    owner = create_user("doc-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _lesson(school, _enroll(school))
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/documentation/")

    assert response.status_code == 200
    body = response.json()
    assert body["windowDays"] == DEFAULT_WINDOW_DAYS
    assert body["lessonsWithoutEntryCount"] == 1


def test_the_endpoint_is_closed_to_somebody_from_another_school(school, reader):
    outsider = create_user("doc-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/documentation/")

    assert response.status_code in (403, 404)


def _reader_scoped(school, email, *, scope, branches=()):
    membership = create_membership(
        create_user(email),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=scope,
    )
    membership.branches.set(branches)
    return membership


def test_amendments_are_counted_for_the_lessons_the_reader_reaches(school):
    """A correction belongs to the lesson it corrects, like the unsigned entries."""

    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    enrollment = _enroll(school)

    for branch in (here, elsewhere):
        lesson = _lesson(school, enrollment)
        lesson.branch = branch
        lesson.save(update_fields=["branch", "updated_at"])
        LessonEntryAmendment.objects.create(
            official_entry=_entry(school, lesson),
            lesson=lesson,
            school=school,
            status=LessonEntryAmendmentStatus.PENDING,
            reason="Korekta",
        )

    scoped = _reader_scoped(
        school,
        "doc-branch-reader@example.com",
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[here],
    )
    wide = _reader_scoped(school, "doc-wide-reader@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert build_documentation_report(scoped, today=TODAY)["amendments"]["total"] == 1
    assert build_documentation_report(wide, today=TODAY)["amendments"]["total"] == 2


def test_certificates_are_counted_for_the_courses_the_reader_reaches(school):
    """A certificate carries no scope; the enrolment behind it does."""

    mine = _enroll(school, closed=True)
    theirs = _enroll(school, closed=True)
    # The number is unique per school, so each certificate gets its own.
    for index, enrollment in enumerate((mine, theirs), start=1):
        TrainingCompletionCertificate.objects.create(
            enrollment=enrollment,
            school=school,
            number=f"{index}/2026",
            issued_at=timezone.now(),
        )
    TrainingCompletionCertificateRefusal.objects.create(
        enrollment=theirs,
        school=school,
        missing_requirements=["PRACTICE_HOURS"],
    )

    scoped = _reader_scoped(school, "doc-own-reader@example.com", scope=SchoolStaffDataScope.OWN)
    mine.assigned_instructor = scoped
    mine.save(update_fields=["assigned_instructor", "updated_at"])
    wide = _reader_scoped(school, "doc-wide-certs@example.com", scope=SchoolStaffDataScope.SCHOOL)

    own_report = build_documentation_report(scoped, today=TODAY)
    assert own_report["certificatesIssued"] == 1
    # The refusal belongs to the course this member does not teach.
    assert own_report["certificatesRefused"] == 0

    wide_report = build_documentation_report(wide, today=TODAY)
    assert wide_report["certificatesIssued"] == 2
    assert wide_report["certificatesRefused"] == 1
