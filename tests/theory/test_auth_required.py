"""All theory endpoints must require authentication."""

import pytest
from rest_framework.test import APIClient

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentProduct
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

UNAUTHENTICATED_CLIENT = APIClient()

THEORY_ENDPOINTS = [
    ("GET", "/api/v1/theory/license-categories/"),
    ("GET", "/api/v1/theory/categories/"),
    ("GET", "/api/v1/theory/summary/"),
    ("GET", "/api/v1/theory/questions/"),
    ("POST", "/api/v1/theory/exam-sessions/"),
    ("GET", "/api/v1/theory/exam-sessions/00000000-0000-0000-0000-000000000001/"),
    ("GET", "/api/v1/theory/exam-attempts/"),
]


@pytest.mark.parametrize("method,url", THEORY_ENDPOINTS)
def test_unauthenticated_request_is_rejected(method, url):
    response = getattr(UNAUTHENTICATED_CLIENT, method.lower())(url)
    assert response.status_code == 401


def test_question_list_requires_subscription(seeded_questions):
    user = create_user()
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/questions/")

    assert response.status_code == 403
    assert response.data["code"] == "theory-subscription-required"


def test_question_list_accessible_with_subscription(seeded_questions):
    user = create_user()
    product = PaymentProduct.objects.get(code="theory-access")
    PaymentEntitlement.objects.create(
        user=user,
        product=product,
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Dostęp do teorii",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/questions/")

    assert response.status_code == 200
