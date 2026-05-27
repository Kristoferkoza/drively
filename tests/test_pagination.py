from rest_framework.test import APIRequestFactory

from apps.common.pagination import get_limit_query_param, get_offset_query_param


def test_limit_query_param_caps_extreme_values():
    request = APIRequestFactory().get("/example/", {"limit": "999"})

    assert get_limit_query_param(request) == 100


def test_limit_query_param_uses_default_for_invalid_values():
    request = APIRequestFactory().get("/example/", {"limit": "invalid"})

    assert get_limit_query_param(request, default=20) == 20


def test_offset_query_param_normalizes_negative_values():
    request = APIRequestFactory().get("/example/", {"offset": "-5"})

    assert get_offset_query_param(request) == 0
