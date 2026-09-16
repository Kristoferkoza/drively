"""Concurrency regression for reviewing a course document (QA-93).

Two office members review the same document at the same moment, one accepting
it, one rejecting it. The document row is locked for the write
(``lock_scoped_course_document``), and the comment on that lock promises the
second write waits instead of recording a stale status.

The stake is not the status field alone. Every document write recomputes the
course's readiness from the documents it reads back, so without the lock the two
requests interleave as: A writes ACCEPTED, B writes REJECTED, A recomputes
readiness from its own stale snapshot. The row then says REJECTED while the
readiness flag says the paperwork is complete, and the office sees a learner
cleared for an exam on a document somebody refused.

Unlike the exam result (`test_exam_result_concurrency.py`), this endpoint takes
no `expectedUpdatedAt`, so neither writer is told it lost: both answer 200 and
the last commit wins. That is the current contract, so what is asserted here is
the invariant the lock does buy, a single coherent outcome, rather than a
conflict the API never promised.

Requires PostgreSQL: SQLite (the fast test lane) has no row locking, so
``select_for_update`` is a silent no-op there and the interleaving cannot be
reproduced.
"""

import threading
from datetime import date

import pytest
from django.db import connection, connections

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseRequirementStatus,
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


def test_two_concurrent_document_reviews_leave_one_coherent_state():
    school = create_school("OSK Wyscig Dokumentow")
    office_a = create_membership(
        create_user("race-document-a@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    office_b = create_membership(
        create_user("race-document-b@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    enrollment = create_enrollment(
        user=create_user("race-document-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.MISSING,
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/"

    barrier = threading.Barrier(2)
    results: list[int] = []
    results_lock = threading.Lock()

    def _attempt(user, review_status):
        try:
            barrier.wait(timeout=5)
            response = authenticated_client(user).patch(
                url,
                {"status": review_status},
                format="json",
            )
            with results_lock:
                results.append(response.status_code)
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_attempt, args=(office_a.user, CourseDocumentStatus.ACCEPTED)),
        threading.Thread(target=_attempt, args=(office_b.user, CourseDocumentStatus.REJECTED)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    # Neither request is refused: the lock serializes them, it does not arbitrate.
    assert results == [200, 200]

    document.refresh_from_db()
    assert document.status in (CourseDocumentStatus.ACCEPTED, CourseDocumentStatus.REJECTED)
    # A reviewed document names its reviewer, whichever of the two landed.
    assert document.verified_by is not None
    assert document.verified_at is not None

    # The invariant the lock buys: readiness was recomputed from the status that
    # actually survived, so the two never disagree about the same document.
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.medical_certificate_completed == (
        document.status == CourseDocumentStatus.ACCEPTED
    )
