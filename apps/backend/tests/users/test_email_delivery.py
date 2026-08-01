"""L26-KOM-02 — draining the e-mail notification queue.

Every e-mail delivery used to stay pending forever: the panel showed a promise
the product never kept. These tests pin the three outcomes and, above all, that
an unconfigured school is *skipped with a reason* rather than failed.
"""

import pytest
from django.core.exceptions import ImproperlyConfigured

from apps.users.models.notifications import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
)
from apps.users.services.email_delivery import (
    DeliveryOutcome,
    DisabledEmailAdapter,
    EmailAdapter,
    ResendEmailAdapter,
    SmtpEmailAdapter,
    get_email_adapter,
    process_pending_email_deliveries,
)
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db


class _RecordingAdapter(EmailAdapter):
    def __init__(self, outcome):
        self.outcome = outcome
        self.sent = []

    def send(self, *, to, subject, body, html=""):
        self.sent.append({"to": to, "subject": subject, "body": body, "html": html})
        return self.outcome


def _pending_delivery(email="student@example.com", title="Przypomnienie"):
    user = create_user(email)
    notification = UserNotification.objects.create(
        user=user,
        title=title,
        message="Jutro masz jazdę o 16:00.",
    )
    return UserNotificationDelivery.objects.create(
        notification=notification,
        channel=UserNotificationDeliveryChannel.EMAIL,
        status=UserNotificationDeliveryStatus.PENDING,
    )


def test_a_delivered_message_records_the_provider_id():
    delivery = _pending_delivery()
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_1"))

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert counts["delivered"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.DELIVERED
    assert delivery.provider_message_id == "msg_1"
    assert delivery.delivered_at is not None
    assert adapter.sent[0]["to"] == "student@example.com"
    assert adapter.sent[0]["subject"] == "Przypomnienie"


def test_without_a_provider_key_delivery_is_skipped_with_the_reason():
    """Nothing is broken — the school simply has not configured e-mail yet."""
    delivery = _pending_delivery("noconfig@example.com")

    counts = process_pending_email_deliveries(
        adapter=DisabledEmailAdapter("Wysyłka e-mail nie jest skonfigurowana.")
    )

    delivery.refresh_from_db()
    assert counts["skipped"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.SKIPPED
    assert "nie jest skonfigurowana" in delivery.error_message


def test_a_provider_error_is_recorded_as_failed_without_leaking_details():
    delivery = _pending_delivery("fail@example.com")
    adapter = _RecordingAdapter(
        DeliveryOutcome(delivered=False, error="Dostawca odrzucił wiadomość (HTTP 422).")
    )

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert counts["failed"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.FAILED
    assert "HTTP 422" in delivery.error_message


def test_a_second_pass_does_not_resend_what_was_already_delivered():
    """The queue is drained, not replayed."""
    delivery = _pending_delivery("once@example.com")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_2"))

    process_pending_email_deliveries(adapter=adapter)
    process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert len(adapter.sent) == 1


def test_a_recipient_without_an_address_is_skipped_not_failed():
    delivery = _pending_delivery("blank@example.com")
    user = delivery.notification.user
    user.email = ""
    user.save(update_fields=["email"])

    counts = process_pending_email_deliveries(
        adapter=_RecordingAdapter(DeliveryOutcome(delivered=True))
    )

    delivery.refresh_from_db()
    assert counts["skipped"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.SKIPPED


def test_demo_addresses_are_never_actually_e_mailed():
    """A burst of bounces from seeded accounts would ruin a new sending domain."""
    delivery = _pending_delivery("student@drively.com")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_3"))

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert adapter.sent == []
    assert counts["skipped"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.SKIPPED
    assert "demonstracyjnych" in delivery.error_message


def test_a_rejected_message_explains_what_to_check():
    """ "HTTP 403" alone does not tell a school what to fix."""
    from urllib.error import HTTPError

    from apps.users.services.email_delivery import _describe_http_error

    message = _describe_http_error(
        HTTPError("https://api.resend.com/emails", 403, "Forbidden", {}, None)
    )

    assert "403" in message
    assert "zweryfikowanej domeny" in message


def test_the_configured_provider_decides_which_adapter_sends(settings):
    """L26-KOM-06: the road out is picked in configuration, not per call site."""
    settings.DEFAULT_FROM_EMAIL = "no-reply@drively.pl"

    settings.EMAIL_PROVIDER = "smtp"
    assert isinstance(get_email_adapter(), SmtpEmailAdapter)

    settings.EMAIL_PROVIDER = "resend"
    settings.RESEND_API_KEY = "re_test_key"
    assert isinstance(get_email_adapter(), ResendEmailAdapter)

    settings.RESEND_API_KEY = ""
    assert isinstance(get_email_adapter(), DisabledEmailAdapter)


def test_an_unknown_provider_is_refused_rather_than_defaulted(settings):
    settings.EMAIL_PROVIDER = "smpt"

    with pytest.raises(ImproperlyConfigured):
        get_email_adapter()
