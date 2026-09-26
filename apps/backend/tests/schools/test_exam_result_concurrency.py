"""Concurrency regression for the exam-result lost update (QA-WEB-068).

Two office members submit a result for the same internal exam within the same
request window, one PASSED, one FAILED. `select_for_update` already
serializes the two `PATCH` transactions so the row itself never ends up
inconsistent, but before this fix neither response said whether its own write
had actually survived: both returned `200` naming the caller's own submitted
result, and the loser found out only by opening the exam again later. With
`expectedUpdatedAt` compared against the row's live `updated_at`, the request
that commits second is told its copy is stale instead of overwriting the
first silently.

Requires PostgreSQL: SQLite (the fast test lane) has no row locking, so
`select_for_update` is a silent no-op there and the interleaving that produces
the race cannot be reproduced.
"""

import threading
from datetime import UTC, date, datetime

import pytest
from django.db import connection, connections

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = [
    # serialized_rollback: the flush after a transactional test also empties what the
    # data migrations wrote, and tests/conftest.py loads it back afterwards for
    # whichever test the worker runs next. This flag keeps that restore consistent
    # by stopping the flush from re-creating content types and permissions first.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row-lock serialization requires PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


def test_two_concurrent_exam_result_writes_yield_exactly_one_conflict():
    school = create_school("OSK Wyscig Egzaminow")
    office_a = create_membership(
        create_user("race-office-a@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    office_b = create_membership(
        create_user("race-office-b@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    student = create_user("race-exam-student@example.com")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=office_a,
    )
    expected_updated_at = exam.updated_at.isoformat()
    url = f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/"

    barrier = threading.Barrier(2)
    results: list[tuple[int, dict]] = []
    results_lock = threading.Lock()

    def _attempt(user, result_status, points):
        try:
            barrier.wait(timeout=5)
            response = authenticated_client(user).patch(
                url,
                {
                    "enrollmentUuid": str(enrollment.uuid),
                    "status": result_status,
                    "theoryPoints": points,
                    "expectedUpdatedAt": expected_updated_at,
                },
                format="json",
            )
            with results_lock:
                results.append((response.status_code, response.data))
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_attempt, args=(office_a.user, CourseExamStatus.PASSED, 74)),
        threading.Thread(target=_attempt, args=(office_b.user, CourseExamStatus.FAILED, 30)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert len(results) == 2
    succeeded = [data for code, data in results if code == 200]
    conflicted = [data for code, data in results if code == 409]

    # Exactly one of the two writes lands; the other is told about the
    # conflict, never silently overwritten and never silently overwriting.
    assert len(succeeded) == 1
    assert len(conflicted) == 1

    exam.refresh_from_db()
    # Whichever result actually landed in the database must be the one the
    # `200` response named, never the loser's.
    assert exam.status == succeeded[0]["status"]
    assert exam.theory_points == succeeded[0]["theoryPoints"]
