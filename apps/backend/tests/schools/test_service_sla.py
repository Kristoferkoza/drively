"""How long the school makes people wait (L26-AN-10 slice 2/8, AN-006).

The failure this file spends most of its assertions on is the flattering
median: an SLA report that averages only the cases that finished describes the
easy ones, because the slowest case is the one still open. So every metric is
checked for counting open intervals too, and the chat metric - where "still
waiting" is most common - is checked twice over.
"""

from datetime import date, timedelta
from decimal import Decimal
from itertools import count

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseChatMessage,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    LessonOfficialEntry,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.selectors.service_sla import (
    METRIC_CODES,
    build_school_sla,
    percentile_nearest_rank,
    resolve_window_days,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

_reader_counter = count(1)


def _school_wide(school):
    """A reader of the whole school, which is what these numbers used to assume.

    The reports narrow to the reader's reach now, so they take a membership
    rather than a school. Every assertion below is about the numbers, not about
    who may see them, so each one reads as the widest reach; the scope cases
    live in test_analytics_data_scope.
    """
    return create_membership(
        create_user(f"report-reader-{next(_reader_counter)}@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )


NOW = timezone.now()
_counter = {"n": 0}


def _enroll(school, **overrides):
    _counter["n"] += 1
    index = _counter["n"]
    created_at = overrides.pop("created_at", NOW - timedelta(days=10))
    enrollment = create_enrollment(
        user=create_user(f"sla-{index}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
        **overrides,
    )
    # `created_at` is auto_now_add, so the interval start has to be written back.
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(created_at=created_at)
    enrollment.refresh_from_db()
    return enrollment


def _metric(school, code, **kwargs):
    payload = build_school_sla(_school_wide(school), now=NOW, **kwargs)
    return next(item for item in payload["metrics"] if item["metric"] == code)


def _say(enrollment, *, by_student: bool, at):
    sender = enrollment.user if by_student else create_user(f"office-{at.timestamp()}@x.pl")
    message = CourseChatMessage.objects.create(
        enrollment=enrollment,
        sender=sender,
        body="tekst",
    )
    CourseChatMessage.objects.filter(pk=message.pk).update(created_at=at)
    return message


@pytest.fixture()
def school():
    return create_school("OSK SLA")


def test_the_nearest_rank_percentile_returns_an_observed_value():
    """p90 should be a wait somebody actually had, not one between two of them."""
    assert percentile_nearest_rank([1.0], 0.9) == 1.0
    assert percentile_nearest_rank([1.0, 2.0], 0.9) == 2.0
    assert percentile_nearest_rank([float(n) for n in range(1, 11)], 0.9) == 9.0
    assert percentile_nearest_rank([5.0, 1.0, 3.0], 0.5) == 3.0


def test_the_window_parameter_is_clamped_rather_than_trusted():
    assert resolve_window_days("30") == 30
    assert resolve_window_days(None) == 90
    assert resolve_window_days("nonsens") == 90
    assert resolve_window_days("-5") == 1
    assert resolve_window_days("99999") == 365


def test_every_metric_the_spec_names_is_present_in_the_payload(school):
    payload = build_school_sla(_school_wide(school), now=NOW)

    assert [item["metric"] for item in payload["metrics"]] == list(METRIC_CODES)
    assert len(METRIC_CODES) == 7


def test_the_wait_the_product_cannot_record_says_so_instead_of_guessing(school):
    """A report that drops its unanswerable question implies it answered all of them."""
    metric = _metric(school, "NEGATIVE_REVIEW_RESPONSE")

    assert metric["isMeasurable"] is False
    assert metric["targetHours"] is None
    assert metric["medianHours"] is None


def test_instructor_assignment_measures_from_signup_to_assignment(school):
    for hours in (24, 48, 96):
        enrollment = _enroll(school, created_at=NOW - timedelta(days=20))
        CourseEnrollment.objects.filter(pk=enrollment.pk).update(
            assigned_instructor_at=NOW - timedelta(days=20) + timedelta(hours=hours)
        )

    metric = _metric(school, "INSTRUCTOR_ASSIGNMENT")

    assert metric["closedCount"] == 3
    assert metric["medianHours"] == 48.0
    assert metric["p90Hours"] == 96.0
    assert metric["targetHours"] == 72
    assert metric["overTargetCount"] == 1


def test_a_signup_still_waiting_for_an_instructor_is_counted_as_open(school):
    """The heart of it: the slowest case is the one that has not finished."""
    _enroll(school, created_at=NOW - timedelta(days=30))

    metric = _metric(school, "INSTRUCTOR_ASSIGNMENT")

    assert metric["closedCount"] == 0
    assert metric["medianHours"] is None
    assert metric["openCount"] == 1
    assert metric["openOverdueCount"] == 1


def test_an_open_case_still_inside_its_target_is_not_overdue(school):
    _enroll(school, created_at=NOW - timedelta(hours=5))

    metric = _metric(school, "INSTRUCTOR_ASSIGNMENT")

    assert metric["openCount"] == 1
    assert metric["openOverdueCount"] == 0


def test_first_office_response_takes_the_earlier_of_assignment_and_message(school):
    """Either counts as the office reacting, so the earlier one is the answer."""
    signed_up = NOW - timedelta(days=10)
    enrollment = _enroll(school, created_at=signed_up)
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(
        assigned_instructor_at=signed_up + timedelta(hours=30)
    )
    _say(enrollment, by_student=False, at=signed_up + timedelta(hours=6))

    metric = _metric(school, "OFFICE_FIRST_RESPONSE")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 6.0


def test_a_message_from_the_student_is_not_the_office_reacting(school):
    signed_up = NOW - timedelta(days=10)
    enrollment = _enroll(school, created_at=signed_up)
    _say(enrollment, by_student=True, at=signed_up + timedelta(hours=1))

    metric = _metric(school, "OFFICE_FIRST_RESPONSE")

    assert metric["closedCount"] == 0
    assert metric["openCount"] == 1


def test_a_chat_reply_is_measured_from_the_question_to_the_answer(school):
    asked = NOW - timedelta(days=5)
    enrollment = _enroll(school, created_at=NOW - timedelta(days=20))
    _say(enrollment, by_student=True, at=asked)
    _say(enrollment, by_student=False, at=asked + timedelta(hours=4))

    metric = _metric(school, "CHAT_REPLY")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 4.0
    assert metric["overTargetCount"] == 0


def test_three_messages_in_a_row_are_one_question_asked_three_times(school):
    """Otherwise an anxious student would make the school's numbers look worse."""
    asked = NOW - timedelta(days=5)
    enrollment = _enroll(school, created_at=NOW - timedelta(days=20))
    _say(enrollment, by_student=True, at=asked)
    _say(enrollment, by_student=True, at=asked + timedelta(hours=1))
    _say(enrollment, by_student=True, at=asked + timedelta(hours=2))
    _say(enrollment, by_student=False, at=asked + timedelta(hours=6))

    metric = _metric(school, "CHAT_REPLY")

    assert metric["closedCount"] == 1
    # From the first of the run, not the last: the wait began with the question.
    assert metric["medianHours"] == 6.0


def test_a_question_nobody_answered_is_open_rather_than_absent(school):
    enrollment = _enroll(school, created_at=NOW - timedelta(days=20))
    _say(enrollment, by_student=True, at=NOW - timedelta(days=3))

    metric = _metric(school, "CHAT_REPLY")

    assert metric["closedCount"] == 0
    assert metric["openCount"] == 1
    assert metric["openOverdueCount"] == 1


def test_a_second_question_after_a_reply_starts_a_new_wait(school):
    start = NOW - timedelta(days=6)
    enrollment = _enroll(school, created_at=NOW - timedelta(days=20))
    _say(enrollment, by_student=True, at=start)
    _say(enrollment, by_student=False, at=start + timedelta(hours=2))
    _say(enrollment, by_student=True, at=start + timedelta(hours=10))
    _say(enrollment, by_student=False, at=start + timedelta(hours=20))

    metric = _metric(school, "CHAT_REPLY")

    assert metric["closedCount"] == 2
    assert metric["medianHours"] == 6.0


def test_first_lesson_is_measured_from_the_assignment(school):
    assigned = NOW - timedelta(days=30)
    enrollment = _enroll(school, created_at=NOW - timedelta(days=40))
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(assigned_instructor_at=assigned)
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=get_category("B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=assigned + timedelta(days=6),
        ends_at=assigned + timedelta(days=6, hours=2),
    )

    metric = _metric(school, "FIRST_LESSON_AFTER_ASSIGNMENT")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 144.0
    assert metric["overTargetCount"] == 0


def test_a_lesson_driven_before_the_assignment_does_not_count_as_the_wait(school):
    """Found on real data: reassignment made this metric report negative waits.

    An instructor can be changed mid-course. `assigned_instructor_at` then
    describes the new assignment while the earliest completed lesson describes
    the old one, and subtracting one from the other produced a median below
    zero, i.e. a school faster than instant.
    """

    enrollment = _enroll(school, created_at=NOW - timedelta(days=60))
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=get_category("B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=NOW - timedelta(days=50),
        ends_at=NOW - timedelta(days=50) + timedelta(hours=2),
    )
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(
        assigned_instructor_at=NOW - timedelta(days=3)
    )

    metric = _metric(school, "FIRST_LESSON_AFTER_ASSIGNMENT")

    assert metric["closedCount"] == 0
    assert metric["medianHours"] is None
    # Still waiting for a first lesson with the new instructor, which is the
    # operationally useful reading rather than a case that simply vanishes.
    assert metric["openCount"] == 1


def test_no_metric_can_report_a_negative_wait(school):
    """A decision stamped before the upload it decided on is a zero wait, not -3 h."""
    enrollment = _enroll(school, created_at=NOW - timedelta(days=60))
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status=CourseDocumentStatus.ACCEPTED,
        verified_at=NOW - timedelta(days=11),
    )
    attachment = CourseDocumentAttachment.objects.create(
        document=document,
        original_filename="pkk.pdf",
        file="documents/pkk.pdf",
    )
    CourseDocumentAttachment.objects.filter(pk=attachment.pk).update(
        created_at=NOW - timedelta(days=10)
    )

    metric = _metric(school, "DOCUMENT_DECISION")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 0.0
    assert metric["p90Hours"] == 0.0


def test_a_document_decision_is_measured_from_the_upload_not_the_checklist_row(school):
    """The checklist row appears when the course starts and nobody uploaded yet.

    Measuring from there would report the student's own delay as the school's
    response time.
    """

    enrollment = _enroll(school, created_at=NOW - timedelta(days=60))
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status=CourseDocumentStatus.ACCEPTED,
        verified_at=NOW - timedelta(days=9),
    )
    CourseDocument.objects.filter(pk=document.pk).update(created_at=NOW - timedelta(days=60))
    attachment = CourseDocumentAttachment.objects.create(
        document=document,
        original_filename="pkk.pdf",
        file="documents/pkk.pdf",
    )
    CourseDocumentAttachment.objects.filter(pk=attachment.pk).update(
        created_at=NOW - timedelta(days=10)
    )

    metric = _metric(school, "DOCUMENT_DECISION")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 24.0


def test_an_uploaded_document_nobody_decided_on_is_open(school):
    enrollment = _enroll(school, created_at=NOW - timedelta(days=60))
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status=CourseDocumentStatus.PENDING,
    )
    attachment = CourseDocumentAttachment.objects.create(
        document=document,
        original_filename="pkk.pdf",
        file="documents/pkk.pdf",
    )
    CourseDocumentAttachment.objects.filter(pk=attachment.pk).update(
        created_at=NOW - timedelta(days=10)
    )

    metric = _metric(school, "DOCUMENT_DECISION")

    assert metric["openCount"] == 1
    assert metric["openOverdueCount"] == 1


def test_a_document_with_no_attachment_is_not_a_wait_at_all(school):
    """A checklist row nobody uploaded to is the student's turn, not the school's."""
    enrollment = _enroll(school, created_at=NOW - timedelta(days=60))
    CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status=CourseDocumentStatus.MISSING,
    )

    metric = _metric(school, "DOCUMENT_DECISION")

    assert metric["closedCount"] == 0
    assert metric["openCount"] == 0


def test_lesson_documentation_is_measured_from_the_end_of_the_lesson(school):
    enrollment = _enroll(school, created_at=NOW - timedelta(days=40))
    ended = NOW - timedelta(days=4)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=get_category("B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=ended - timedelta(hours=2),
        ends_at=ended,
    )
    LessonOfficialEntry.objects.create(
        lesson=lesson,
        school=school,
        enrollment=enrollment,
        category_snapshot="B",
        lesson_date=ended.date(),
        started_at=ended - timedelta(hours=2),
        ended_at=ended,
        duration_minutes=120,
        practice_units=Decimal("2.00"),
        kilometers=Decimal("30.00"),
        locked_at=ended + timedelta(hours=30),
    )

    metric = _metric(school, "LESSON_DOCUMENTATION")

    assert metric["closedCount"] == 1
    assert metric["medianHours"] == 30.0
    assert metric["targetHours"] == 24
    assert metric["overTargetCount"] == 1


def test_cases_older_than_the_window_are_left_out(school):
    old = _enroll(school, created_at=NOW - timedelta(days=200))
    CourseEnrollment.objects.filter(pk=old.pk).update(
        assigned_instructor_at=NOW - timedelta(days=199)
    )

    assert _metric(school, "INSTRUCTOR_ASSIGNMENT")["closedCount"] == 0
    assert _metric(school, "INSTRUCTOR_ASSIGNMENT", window_days=365)["closedCount"] == 1


def test_one_school_never_appears_in_another_report(school):
    other = create_school("OSK Obok")
    enrollment = _enroll(other, created_at=NOW - timedelta(days=10))
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(
        assigned_instructor_at=NOW - timedelta(days=9)
    )

    assert _metric(school, "INSTRUCTOR_ASSIGNMENT")["closedCount"] == 0
    assert _metric(other, "INSTRUCTOR_ASSIGNMENT")["closedCount"] == 1


def test_a_school_with_nothing_to_measure_says_so(school):
    payload = build_school_sla(_school_wide(school), now=NOW)

    assert payload["isMeasured"] is False
    assert all(item["medianHours"] is None for item in payload["metrics"])


def test_the_endpoint_answers_for_a_member_of_the_school(school):
    owner = create_user("sla-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enroll(school, created_at=NOW - timedelta(days=2))
    client = authenticated_client(owner)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/analytics/service-sla/?dni=30"
    )

    assert response.status_code == 200
    body = response.json()
    assert body["windowDays"] == 30
    assert len(body["metrics"]) == 7


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("sla-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/service-sla/")

    assert response.status_code in (403, 404)
