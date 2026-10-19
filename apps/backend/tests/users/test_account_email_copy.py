"""Account e-mails address the reader without assuming who they are."""

import pytest

from apps.common.brand import BRAND_NAME
from apps.users import emails
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db


def test_account_emails_word_the_footer_and_the_invitation_neutrally(monkeypatch):
    sent = []
    monkeypatch.setattr(emails, "send_account_email", lambda **message: sent.append(message))
    user = create_user("copy@example.com")

    emails.send_password_reset_message(user)
    emails.send_school_invitation_message(user, school_name="OSK Kowalski")
    emails.send_existing_account_notice(user)

    reset, invitation, notice = sent
    assert reset["body"].endswith("Jeśli ta prośba nie pochodzi od Ciebie, zignoruj tę wiadomość.")
    # The recipient of an invitation asked for nothing, and a school name takes no verb.
    assert invitation["subject"] == f"OSK Kowalski: Twoje konto w {BRAND_NAME}"
    assert f"Zapisano Cię na kurs (OSK Kowalski) i założono Ci konto w {BRAND_NAME}." in (
        invitation["body"]
    )
    assert invitation["body"].endswith(
        "Jeśli ta wiadomość nie jest przeznaczona dla Ciebie, zignoruj ją."
    )
    assert "Jeśli to Ty, zaloguj się." in notice["body"]
    for message in sent:
        assert "łeś" not in message["body"]
