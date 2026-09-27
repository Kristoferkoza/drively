"""Client factory shared by every API test."""

from rest_framework.test import APIClient


def authenticated_client(user):
    """Return an API client acting as ``user``; who the person is stays at the call site,
    because that is what a permission test is about.
    """
    client = APIClient()
    client.force_authenticate(user=user)
    return client
