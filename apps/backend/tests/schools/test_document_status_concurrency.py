"""Two office members accept and reject the same document at once. Neither request sends
`expectedUpdatedAt`, so the last commit wins; the lock guarantees one coherent row, status and
reviewer together. PostgreSQL only: SQLite has no row locking.
"""

import threading
from datetime import date

import pytest
from django.db import connection, connections

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = [
    # serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
    # after a transactional test also empties what the data migrations wrote.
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
