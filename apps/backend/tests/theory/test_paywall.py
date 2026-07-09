import pytest
from rest_framework.test import APIClient

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentProduct
from apps.theory.services import create_exam_session, finish_exam_session

pytestmark = pytest.mark.django_db


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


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
    assert second_response.data["code"] == "theory-daily-free-exam-limit"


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
    assert response.data["code"] == "theory-subscription-required"


def test_access_summary_reports_daily_free_attempts(user, seeded_questions):
    finish_exam_session(user=user, session_id=create_exam_session(user).id)

    response = authenticated_client(user).get("/api/v1/payments/access/")

    assert response.status_code == 200
    assert response.data["theory"]["hasTheoryAccess"] is False
    assert response.data["theory"]["freeExamAttemptsRemainingToday"] == 0
    assert response.data["theory"]["canCreateExamSession"] is False
