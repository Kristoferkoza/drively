from django.contrib.auth import get_user_model


def create_user(email="driver@example.com", password="StrongPass123!", **extra_fields):
    return get_user_model().objects.create_user(
        email=email,
        password=password,
        **extra_fields,
    )
