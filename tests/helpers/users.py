from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient


def create_user(email="driver@example.com", password="StrongPass123!", **extra_fields):
    return get_user_model().objects.create_user(
        email=email,
        password=password,
        **extra_fields,
    )


def create_verified_user(
    email="driver@example.com",
    password="StrongPass123!",
    **extra_fields,
):
    extra_fields.setdefault("email_verified_at", timezone.now())
    return create_user(email=email, password=password, **extra_fields)


def authenticated_client(user=None, **user_fields):
    user = user or create_user(**user_fields)
    client = APIClient()
    client.force_authenticate(user=user)
    return client, user
