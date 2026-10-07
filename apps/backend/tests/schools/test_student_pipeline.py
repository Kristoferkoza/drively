"""Where every course stands: each course lands in exactly one stage and the counts sum to the
total, and every stage's count matches the list its link opens.
"""

from datetime import date, timedelta
from decimal import Decimal
from itertools import count

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstallment,
    CoursePayment,
    CoursePaymentStatus,
    SchoolStaffDataScope,
)
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.selectors.dashboard.students import (
    get_school_dashboard_students,
    get_students_waiting_for_instructor_count,
)
from apps.schools.selectors.student_pipeline import (
    STAGE_DISPLAY_ORDER,
    STAGES,
    annotate_pipeline_stage,
    apply_pipeline_stage_filter,
    build_student_pipeline,
    pipeline_scope,
    resolve_stage_code,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

_reader_counter = count(1)


def _school_wide(school):
    """A reader of the whole school: these assertions are about the numbers,
    and the scope cases live in test_analytics_data_scope.
    """
    return create_membership(
        create_user(f"report-reader-{next(_reader_counter)}@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )


_counter = {"n": 0}


def _enroll(school, **overrides):
    """A course that has cleared every gate, unless an override says otherwise."""

    _counter["n"] += 1
    index = _counter["n"]
    paid = overrides.pop("paid", True)
    requirements_done = overrides.pop("requirements_done", True)
    instructor = overrides.pop("instructor", None)

    fields = {
        "category": "B",
        "course_label": "Standardowy",
        "status": "ACTIVE",
        "started_at": date(2026, 1, 10),
        "practice_done": Decimal("10.00"),
        "practice_required": Decimal("30.00"),
        "instructor_name": "Jan Instruktor",
        "last_lesson_at": timezone.now() - timedelta(days=2),
    }
    fields.update(overrides)

    enrollment = CourseEnrollment.objects.create(
        user=create_user(f"pipeline-{index}@example.com"),
        school=school,
        **fields,
    )
    if instructor is not None:
        enrollment.assigned_instructor = instructor
        enrollment.assigned_instructor_at = timezone.now() - timedelta(days=5)
        enrollment.save(update_fields=["assigned_instructor", "assigned_instructor_at"])
    if paid:
        CoursePayment.objects.create(
            user=enrollment.user,
            enrollment=enrollment,
            amount=300000,
            status=CoursePaymentStatus.SUCCEEDED,
            provider_reference=f"pipeline-{index}",
            paid_at=timezone.now() - timedelta(days=20),
        )
    if requirements_done:
        _accept(enrollment, CourseDocumentType.PKK)
        _accept(enrollment, CourseDocumentType.MEDICAL_CERTIFICATE)
    return enrollment


def _accept(enrollment, document_type):
    CourseDocument.objects.create(
        enrollment=enrollment, type=document_type, status=CourseDocumentStatus.ACCEPTED
    )


@pytest.fixture
def school():
    return create_school("OSK Pipeline")


def _stage_of(enrollment):
    return (
        annotate_pipeline_stage(CourseEnrollment.objects.filter(pk=enrollment.pk))
        .values_list("pipeline_stage", flat=True)
        .first()
    )


def _counts(school):
    payload = build_student_pipeline(_school_wide(school))
    return {stage["stage"]: stage["count"] for stage in payload["stages"]}


def test_a_signup_that_never_paid_is_a_new_signup(school):
    enrollment = _enroll(school, paid=False, requirements_done=False)

    assert _stage_of(enrollment) == "NEW"


def test_a_failed_checkout_alone_is_still_a_new_signup(school):
    enrollment = _enroll(school, paid=False, requirements_done=False)
    CoursePayment.objects.create(
        user=enrollment.user,
        enrollment=enrollment,
        amount=300000,
        status=CoursePaymentStatus.FAILED,
        provider_reference="pipeline-unpaid",
    )

    assert _stage_of(enrollment) == "NEW"


def test_an_overdue_instalment_is_the_payment_stage(school):
    enrollment = _enroll(school, requirements_done=False)
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=500,
        due_on=timezone.localdate() - timedelta(days=1),
    )

    assert _stage_of(enrollment) == "PAYMENT"


def test_the_report_reads_overdue_instalments_on_its_own_day(school):
    enrollment = _enroll(school, requirements_done=False)
    due_on = timezone.localdate() + timedelta(days=5)
    CourseInstallment.objects.create(enrollment=enrollment, amount=500, due_on=due_on)

    def stage_on(day):
        return (
            annotate_pipeline_stage(CourseEnrollment.objects.filter(pk=enrollment.pk), today=day)
            .values_list("pipeline_stage", flat=True)
            .first()
        )

    assert stage_on(due_on) != "PAYMENT"
    assert stage_on(due_on + timedelta(days=1)) == "PAYMENT"


def test_a_paid_instalment_moves_a_signup_on_from_new(school):
    enrollment = _enroll(school, paid=False, requirements_done=False, practice_done=Decimal("0.00"))
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=500,
        due_on=timezone.localdate() + timedelta(days=10),
        paid_at=timezone.now(),
    )

    assert _stage_of(enrollment) == "FORMALITIES"


def test_a_missing_medical_certificate_holds_the_course_in_formalities(school):
    enrollment = _enroll(school, requirements_done=False, practice_done=Decimal("0.00"))
    _accept(enrollment, CourseDocumentType.PKK)
    CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.RECEIVED,
    )

    assert _stage_of(enrollment) == "FORMALITIES"


def test_a_course_with_no_document_rows_is_also_in_formalities(school):
    """A placeholder can be missing, and nothing accepted is not a finished formality."""
    enrollment = _enroll(school, requirements_done=False, practice_done=Decimal("0.00"))

    assert _stage_of(enrollment) == "FORMALITIES"


def test_a_learner_already_driving_is_in_practice_with_papers_missing(school):
    enrollment = _enroll(school, requirements_done=False)

    assert _stage_of(enrollment) == "ACTIVE_PRACTICE"


def test_a_course_nobody_teaches_waits_for_an_instructor_before_money_and_papers(school):
    enrollment = _enroll(school, paid=False, requirements_done=False, instructor_name="")

    assert _stage_of(enrollment) == "AWAITING_INSTRUCTOR"


def test_the_roster_the_tile_the_queue_and_the_stage_count_the_same_waiting_learners(school):
    owner = create_membership(
        create_user("pipeline-waiting-owner@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    _enroll(school, instructor_name="")
    _enroll(school, paid=False, requirements_done=False, instructor_name="")
    _enroll(school)
    closed = _enroll(school, instructor_name="")
    closed.status = "INACTIVE"
    closed.save(update_fields=["status"])

    roster = authenticated_client(owner.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/", {"instructor": "unassigned"}
    )
    stages = {stage["stage"]: stage["count"] for stage in build_student_pipeline(owner)["stages"]}

    assert roster.data["totalCount"] == 2
    assert roster.data["withoutInstructorCount"] == 2
    assert get_school_dashboard_students(owner)["unassignedActiveStudents"] == 2
    assert get_students_waiting_for_instructor_count(owner) == 2
    assert stages["AWAITING_INSTRUCTOR"] == 2


def test_a_paid_course_with_nobody_assigned_waits_for_an_instructor(school):
    enrollment = _enroll(school, instructor_name="")

    assert _stage_of(enrollment) == "AWAITING_INSTRUCTOR"


def test_an_assigned_course_with_no_hours_waits_for_the_first_lesson(school):
    enrollment = _enroll(school, practice_done=Decimal("0.00"))

    assert _stage_of(enrollment) == "AWAITING_FIRST_LESSON"


def test_a_course_part_way_through_the_hours_is_active_practice(school):
    enrollment = _enroll(school, practice_done=Decimal("12.00"))

    assert _stage_of(enrollment) == "ACTIVE_PRACTICE"


def test_a_course_with_the_hours_done_is_ready_for_the_exam(school):
    enrollment = _enroll(school, practice_done=Decimal("30.00"))

    assert _stage_of(enrollment) == "EXAM_READY"


def test_a_failed_state_exam_moves_the_course_out_of_practice(school):
    """The one group the office has to call, so it must not hide among the rest."""
    enrollment = _enroll(school, practice_done=Decimal("30.00"))
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        scheduled_at=timezone.now() - timedelta(days=9),
    )

    assert _stage_of(enrollment) == "AFTER_FAILED_EXAM"


def test_passing_later_takes_the_course_back_out_of_that_stage(school):
    enrollment = _enroll(school, practice_done=Decimal("30.00"))
    for status in (CourseExamStatus.FAILED, CourseExamStatus.PASSED):
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            scheduled_at=timezone.now() - timedelta(days=9),
        )

    assert _stage_of(enrollment) == "EXAM_READY"


def test_an_internal_exam_failure_is_not_a_state_exam_failure(school):
    """A school's own exam can be retaken next week; it is not this stage."""
    enrollment = _enroll(school, practice_done=Decimal("30.00"))
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        scheduled_at=timezone.now() - timedelta(days=3),
    )

    assert _stage_of(enrollment) == "EXAM_READY"


def test_a_completed_course_is_finished(school):
    enrollment = _enroll(
        school,
        status="INACTIVE",
        closed_at=timezone.now() - timedelta(days=4),
        closure_reason=CourseClosureReason.COMPLETED,
    )

    assert _stage_of(enrollment) == "FINISHED"


def test_an_interrupted_course_is_not_reported_as_finished(school):
    """Both close the record book; only one of them is a school that delivered."""
    enrollment = _enroll(
        school,
        status="INACTIVE",
        closed_at=timezone.now() - timedelta(days=4),
        closure_reason=CourseClosureReason.INTERRUPTED,
    )

    assert _stage_of(enrollment) == "SUSPENDED_OR_CANCELLED"


def test_a_suspended_course_leaves_the_live_stages(school):
    enrollment = _enroll(school, status="SUSPENDED")

    assert _stage_of(enrollment) == "SUSPENDED_OR_CANCELLED"


def test_every_course_lands_in_exactly_one_stage(school):
    """The partition, asserted rather than assumed.

    The progress-band chart in the same module shipped the opposite of this
    once: a row matching no bucket disappeared from the count.
    """

    _enroll(school, paid=False, requirements_done=False)
    _enroll(school, requirements_done=False)
    _enroll(school, instructor_name="")
    _enroll(school, practice_done=Decimal("0.00"))
    _enroll(school, practice_done=Decimal("12.00"))
    _enroll(school, practice_done=Decimal("30.00"))
    _enroll(school, status="SUSPENDED")

    payload = build_student_pipeline(_school_wide(school))

    assert payload["unclassifiedCount"] == 0
    assert sum(stage["count"] for stage in payload["stages"]) == payload["totalCount"]
    assert payload["totalCount"] == CourseEnrollment.objects.filter(school=school).count()


def test_the_drill_down_returns_exactly_what_the_stage_counted(school):
    """Clicking a stage that reads 7 must not open a list of 5."""
    _enroll(school, paid=False, requirements_done=False)
    _enroll(school, requirements_done=False)
    _enroll(school, instructor_name="")
    _enroll(school, practice_done=Decimal("0.00"))
    _enroll(school, practice_done=Decimal("12.00"))
    _enroll(school, practice_done=Decimal("30.00"))
    _enroll(school, status="SUSPENDED")

    counts = _counts(school)
    base = CourseEnrollment.objects.filter(school=school)

    for code in STAGE_DISPLAY_ORDER:
        listed = apply_pipeline_stage_filter(base, code).count()
        assert listed == counts[code], f"stage {code} counted {counts[code]}, listed {listed}"


def test_an_unknown_stage_parameter_is_ignored_rather_than_guessed(school):
    assert resolve_stage_code("ACTIVE_PRACTICE") == "ACTIVE_PRACTICE"
    assert resolve_stage_code("active_practice") == "ACTIVE_PRACTICE"
    assert resolve_stage_code("NIE_MA_TAKIEGO") is None
    assert resolve_stage_code("") is None
    assert resolve_stage_code(None) is None


def test_one_school_does_not_appear_in_another_pipeline(school):
    _enroll(school, practice_done=Decimal("12.00"))
    other = create_school("OSK Obok")
    _enroll(other, practice_done=Decimal("12.00"))

    assert _counts(school)["ACTIVE_PRACTICE"] == 1
    assert _counts(other)["ACTIVE_PRACTICE"] == 1


def test_a_long_closed_course_leaves_the_window_but_a_live_one_never_does(school):
    """A course nobody touched in two years is the row this panel exists for."""
    _enroll(
        school,
        status="INACTIVE",
        closed_at=timezone.now() - timedelta(days=800),
        closure_reason=CourseClosureReason.COMPLETED,
    )
    _enroll(
        school,
        practice_done=Decimal("12.00"),
        started_at=date(2024, 1, 5),
    )

    counts = _counts(school)

    assert counts["FINISHED"] == 0
    assert counts["ACTIVE_PRACTICE"] == 1


def test_the_median_measures_time_since_entering_the_stage(school):
    """Three courses waiting 2, 6 and 10 days for a first lesson: the median is 6."""
    for days in (2, 6, 10):
        enrollment = _enroll(school, practice_done=Decimal("0.00"))
        CourseEnrollment.objects.filter(pk=enrollment.pk).update(
            assigned_instructor_at=timezone.now() - timedelta(days=days)
        )

    stage = next(
        item
        for item in build_student_pipeline(_school_wide(school))["stages"]
        if item["stage"] == "AWAITING_FIRST_LESSON"
    )

    assert stage["count"] == 3
    assert stage["measuredCount"] == 3
    assert stage["medianDaysInStage"] == 6


def test_a_stage_with_no_start_date_reports_no_median_rather_than_zero(school):
    enrollment = _enroll(school, practice_done=Decimal("0.00"))
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(assigned_instructor_at=None)

    stage = next(
        item
        for item in build_student_pipeline(_school_wide(school))["stages"]
        if item["stage"] == "AWAITING_FIRST_LESSON"
    )

    assert stage["count"] == 1
    assert stage["measuredCount"] == 0
    assert stage["medianDaysInStage"] is None


def test_only_courses_past_the_stage_threshold_are_counted_as_overdue(school):
    """The threshold for a first lesson is 14 days, so 13 is not late and 20 is."""
    for days in (13, 20, 40):
        enrollment = _enroll(school, practice_done=Decimal("0.00"))
        CourseEnrollment.objects.filter(pk=enrollment.pk).update(
            assigned_instructor_at=timezone.now() - timedelta(days=days)
        )

    stage = next(
        item
        for item in build_student_pipeline(_school_wide(school))["stages"]
        if item["stage"] == "AWAITING_FIRST_LESSON"
    )

    assert stage["overdueDays"] == 14
    assert stage["overdueCount"] == 2


def test_nothing_about_a_closed_course_is_ever_late(school):
    _enroll(
        school,
        status="INACTIVE",
        closed_at=timezone.now() - timedelta(days=200),
        closure_reason=CourseClosureReason.COMPLETED,
    )

    stage = next(
        item
        for item in build_student_pipeline(_school_wide(school))["stages"]
        if item["stage"] == "FINISHED"
    )

    assert stage["overdueDays"] is None
    assert stage["overdueCount"] == 0


def test_an_empty_school_reports_every_stage_at_zero(school):
    """An empty pipeline is still a pipeline: ten rows, all zero, no missing keys."""
    payload = build_student_pipeline(_school_wide(school))

    assert [stage["stage"] for stage in payload["stages"]] == list(STAGE_DISPLAY_ORDER)
    assert payload["totalCount"] == 0
    assert all(stage["count"] == 0 for stage in payload["stages"])
    assert all(stage["medianDaysInStage"] is None for stage in payload["stages"])


def test_the_display_order_covers_every_stage_that_can_be_assigned(school):
    """A stage missing from the display order would be counted and never shown."""
    assert set(STAGE_DISPLAY_ORDER) == {stage.code for stage in STAGES}
    assert len(STAGE_DISPLAY_ORDER) == len(STAGES)


def test_the_report_does_not_grow_a_query_per_course(school):
    """One pass over the rows, whatever the school's size."""
    from django.db import connection
    from django.test.utils import CaptureQueriesContext

    for _ in range(3):
        _enroll(school, practice_done=Decimal("12.00"))
    with CaptureQueriesContext(connection) as few:
        build_student_pipeline(_school_wide(school))

    for _ in range(9):
        _enroll(school, practice_done=Decimal("12.00"))
    with CaptureQueriesContext(connection) as many:
        build_student_pipeline(_school_wide(school))

    assert len(few.captured_queries) > 0
    assert len(many.captured_queries) == len(few.captured_queries)


def test_the_endpoint_answers_for_a_member_of_the_school(school):
    owner = create_user("pipeline-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enroll(school, practice_done=Decimal("12.00"))
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/student-pipeline/")

    assert response.status_code == 200
    body = response.json()
    assert len(body["stages"]) == len(STAGE_DISPLAY_ORDER)
    assert body["totalCount"] == 1


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("pipeline-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/student-pipeline/")

    assert response.status_code in (403, 404)


def test_the_scope_keeps_live_courses_of_any_age(school):
    """Guards the window rule itself rather than only its effect on one count."""
    _enroll(school, practice_done=Decimal("12.00"))

    scoped = pipeline_scope(_school_wide(school), window_start=date(2026, 8, 1))

    assert scoped.count() == 1
