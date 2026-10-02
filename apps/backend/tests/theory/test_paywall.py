from datetime import timedelta

import pytest
from django.utils import timezone

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentProduct
from apps.theory.services import create_exam_session, finish_exam_session
from tests.helpers.api import authenticated_client
from tests.helpers.theory import grant_theory_access

pytestmark = pytest.mark.django_db


def test_free_user_can_create_one_exam_session_per_day(user, seeded_questions):
    client = authenticated_client(user)

    first_response = client.post(
        "/api/v1/theory/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )
    second_response = client.post(
        "/api/v1/theory/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 403
    assert second_response.data["codes"] == "free_exam_limit_reached"


def test_theory_entitlement_unlocks_more_exam_sessions(user, seeded_questions):
    product = PaymentProduct.objects.get(code="theory-access")
    PaymentEntitlement.objects.create(
        user=user,
        product=product,
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Pełny dostęp do nauki teorii",
    )
    client = authenticated_client(user)

    responses = [
        client.post(
            "/api/v1/theory/exam-sessions/",
            {"licenseCategory": "B"},
            format="json",
        )
        for _index in range(2)
    ]

    assert [response.status_code for response in responses] == [201, 201]


def test_free_user_cannot_access_paid_theory_practice_modes(user, seeded_questions):
    client = authenticated_client(user)

    response = client.get("/api/v1/theory/quick-review/")

    assert response.status_code == 403
    assert response.data["codes"] == "theory_access_required"


def test_access_summary_reports_daily_free_attempts(user, seeded_questions):
    finish_exam_session(user=user, session_id=create_exam_session(user).id)

    response = authenticated_client(user).get("/api/v1/payments/access/")

    assert response.status_code == 200
    assert response.data["theory"]["hasTheoryAccess"] is False
    assert response.data["theory"]["freeExamAttemptsRemainingToday"] == 0
    assert response.data["theory"]["canCreateExamSession"] is False


def test_an_exam_taken_with_access_leaves_the_free_attempt_once_access_ends(user, seeded_questions):
    entitlement = grant_theory_access(user)
    client = authenticated_client(user)
    paid = client.post("/api/v1/theory/exam-sessions/", {"licenseCategory": "B"}, format="json")
    entitlement.expires_at = timezone.now() - timedelta(seconds=1)
    entitlement.save(update_fields=("expires_at",))

    summary = client.get("/api/v1/payments/access/").data["theory"]
    free = client.post("/api/v1/theory/exam-sessions/", {"licenseCategory": "B"}, format="json")
    after_free = client.post(
        "/api/v1/theory/exam-sessions/", {"licenseCategory": "B"}, format="json"
    )

    assert paid.status_code == 201
    assert summary["freeExamAttemptsRemainingToday"] == 1
    assert free.status_code == 201
    assert after_free.status_code == 403
    assert after_free.data["codes"] == "free_exam_limit_reached"
