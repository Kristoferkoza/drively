from apps.common.frontend_urls import build_frontend_url


def test_joins_the_host_and_the_path_with_one_slash(settings):
    settings.FRONTEND_APP_URL = "https://app.example.test/"

    assert build_frontend_url("/logowanie") == "https://app.example.test/logowanie"
    assert build_frontend_url("logowanie") == "https://app.example.test/logowanie"


def test_appends_the_query_string_when_there_are_params(settings):
    settings.FRONTEND_APP_URL = "https://app.example.test"

    url = build_frontend_url("/logowanie", {"socialAuthError": "provider_denied"})

    assert url == "https://app.example.test/logowanie?socialAuthError=provider_denied"
    assert build_frontend_url("/logowanie", {}) == "https://app.example.test/logowanie"
