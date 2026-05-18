import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


def test_user_can_register_with_email_and_password():
    client = APIClient()

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["email"] == "new-driver@example.com"
    assert "password" not in response.data
    assert get_user_model().objects.filter(email="new-driver@example.com").exists()
