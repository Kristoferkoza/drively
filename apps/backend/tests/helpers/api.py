"""Client factory shared by every API test."""

from rest_framework.test import APIClient


def authenticated_client(user):
    """Return an API client acting as ``user``.

    Five hundred tests opened with the same two lines. The pair is one thought,
    "this request comes from that person", and a test that spells it out twice
    says nothing more than a test that names it once. Who the person is stays
    at the call site, because that is what a permission test is about.
    """
    client = APIClient()
    client.force_authenticate(user=user)
    return client
