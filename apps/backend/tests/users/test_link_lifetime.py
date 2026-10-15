"""Every e-mailed link says how long it works, in the message and in the answer of the screen that sent it."""

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.users import emails
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db

DEFAULT_SENTENCE = "Link działa przez 3 dni."


def test_each_link_message_says_how_long_the_link_works(monkeypatch):
    sent = []
    monkeypatch.setattr(emails, "send_account_email", lambda **message: sent.append(message))
    user = create_user("link@example.com")

    emails.send_email_verification_message(user)
    emails.send_password_reset_message(user)
    emails.send_school_invitation_message(user, school_name="OSK Link")

    assert len(sent) == 3
    for message in sent:
        assert DEFAULT_SENTENCE in message["body"]
        assert DEFAULT_SENTENCE in message["html"]


@pytest.mark.parametrize(
    ("seconds", "sentence"),
    [
        (24 * 3600, "Link działa przez 1 dzień."),
        (2 * 3600, "Link działa przez 2 godziny."),
        (12 * 3600, "Link działa przez 12 godzin."),
        (22 * 3600, "Link działa przez 22 godziny."),
    ],
)
def test_the_sentence_follows_the_setting_that_expires_the_token(settings, seconds, sentence):
    settings.PASSWORD_RESET_TIMEOUT = seconds

    assert emails.describe_link_lifetime() == sentence


@pytest.mark.parametrize(
    "route", ["auth-password-reset-request", "auth-email-verification-request"]
)
def test_the_answer_is_the_same_whether_the_account_exists_or_not(settings, route):
    # The development stack echoes the link to a known address; production never does.
    settings.EMAIL_DEBUG_LINKS = False
    create_user("link@example.com")

    known, unknown = (
        APIClient().post(reverse(route), {"email": email}, format="json")
        for email in ("link@example.com", "nikt@example.com")
    )

    assert known.status_code == unknown.status_code == 200
    assert known.data == unknown.data
    assert known.data["linkLifetime"] == DEFAULT_SENTENCE
