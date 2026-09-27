"""L26-KOM-02, draining the e-mail notification queue.

Every e-mail delivery used to stay pending forever: the panel showed a promise
the product never kept. These tests pin the three outcomes and, above all, that
an unconfigured school is *skipped with a reason* rather than failed.
"""

from datetime import timedelta
from smtplib import SMTPRecipientsRefused, SMTPSenderRefused
from urllib.error import URLError

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import EmailMultiAlternatives
from django.utils import timezone

from apps.common.brand import BRAND_NAME, DEMO_EMAIL_DOMAIN
from apps.users.models.email_events import (
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from apps.users.models.notifications import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
)
from apps.users.services.email_adapters import (
    DeliveryOutcome,
    DisabledEmailAdapter,
    EmailAdapter,
    EmailDeliveryError,
    EmailSuppressedError,
    ResendEmailAdapter,
    SmtpEmailAdapter,
    is_retryable_status,
)
from apps.users.services.email_content import OPEN_IN_APP_LABEL
from apps.users.services.email_delivery import (
    MAX_DELIVERY_ATTEMPTS,
    RATE_LIMIT_RETRY_DELAY_MINUTES,
    delivery_attempts,
    get_email_adapter,
    process_pending_email_deliveries,
    send_account_email,
)
from apps.users.services.email_suppression import is_suppressed
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db


class _RecordingAdapter(EmailAdapter):
    def __init__(self, outcome):
        self.outcome = outcome
        self.sent = []

    def send(self, *, to, subject, body, html=""):
        self.sent.append({"to": to, "subject": subject, "body": body, "html": html})
        return self.outcome


def _pending_delivery(
    email="student@example.com",
    title="Przypomnienie",
    *,
    action_url="",
    action_label="",
):
    user = create_user(email)
    notification = UserNotification.objects.create(
        user=user,
        title=title,
        message="Jutro masz jazdę o 16:00.",
        action_url=action_url,
        action_label=action_label,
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
    """Nothing is broken, the school simply has not configured e-mail yet."""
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
    delivery = _pending_delivery(f"student@{DEMO_EMAIL_DOMAIN}")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_3"))

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert adapter.sent == []
    assert counts["skipped"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.SKIPPED
    assert "demonstracyjnych" in delivery.error_message


def test_account_mail_is_blocked_for_demo_addresses_too(monkeypatch):
    """The guard is a property of the module, not of the queue road alone (QA-MAIL-001)."""

    def _adapter_must_not_be_reached(**kwargs):
        raise AssertionError("get_email_adapter was reached for a blocked recipient")

    monkeypatch.setattr(
        "apps.users.services.email_delivery.get_email_adapter",
        _adapter_must_not_be_reached,
    )

    with pytest.raises(EmailDeliveryError, match="demonstracyjnych"):
        send_account_email(to=f"student@{DEMO_EMAIL_DOMAIN}", subject="Reset hasła", body="tresc")


def test_a_rejected_message_explains_what_to_check():
    """ "HTTP 403" alone does not tell a school what to fix."""
    from urllib.error import HTTPError

    from apps.users.services.email_adapters import _describe_http_error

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


class _ScriptedAdapter(EmailAdapter):
    """Answers with each outcome in turn, then repeats the last one."""

    def __init__(self, *outcomes):
        self.outcomes = list(outcomes)
        self.calls = 0

    def send(self, *, to, subject, body, html=""):
        outcome = self.outcomes[min(self.calls, len(self.outcomes) - 1)]
        self.calls += 1
        return outcome


def _rate_limited():
    return DeliveryOutcome(
        delivered=False,
        error="Dostawca odrzucił wiadomość (HTTP 429).",
        retryable=True,
        rate_limited=True,
    )


def _server_error():
    return DeliveryOutcome(
        delivered=False,
        error="Dostawca odrzucił wiadomość (HTTP 500).",
        retryable=True,
    )


def _due_now(delivery):
    """What the ticker sees once the wait has passed."""
    UserNotificationDelivery.objects.filter(pk=delivery.pk).update(
        scheduled_at=timezone.now() - timedelta(seconds=1)
    )


@pytest.mark.parametrize(
    ("status_code", "retryable"),
    [(429, True), (500, True), (503, True), (422, False), (403, False), (401, False)],
)
def test_only_a_busy_provider_is_worth_asking_again(status_code, retryable):
    """L26-KOM-05: "not now" and "not ever" are different answers.

    A rejected sender or an invalid address does not improve by waiting, and
    retrying it is spam with extra steps. A 429 or a 5xx is the provider asking
    for a moment.
    """

    assert is_retryable_status(status_code) is retryable


def test_a_rate_limited_message_waits_instead_of_failing():
    delivery = _pending_delivery("busy@example.com")
    adapter = _ScriptedAdapter(_rate_limited())

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert counts == {
        "delivered": 0,
        "failed": 0,
        "skipped": 0,
        "retrying": 1,
        "remaining": 1,
        "waiting": 1,
    }
    assert delivery.status == UserNotificationDeliveryStatus.PENDING
    assert delivery_attempts(delivery) == 1
    assert delivery.scheduled_at > timezone.now()
    # The team can see what happened without waiting for the final failure.
    assert "429" in delivery.error_message
    assert "Próba 1 z 4" in delivery.error_message


def test_a_rate_limited_message_waits_for_the_provider_s_daily_reset():
    """QA-MAIL-005: a spent daily quota does not lift in 45 minutes.

    The same 429 that used to follow the 5/15/45-minute transient ladder now
    gets its own, much longer wait, so it survives past the provider's daily
    reset instead of exhausting its four tries inside the same spent day.
    """
    delivery = _pending_delivery("quota@example.com")
    adapter = _ScriptedAdapter(_rate_limited())

    process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    wait = delivery.scheduled_at - timezone.now()
    assert wait > timedelta(minutes=RATE_LIMIT_RETRY_DELAY_MINUTES - 1)
    assert f"{RATE_LIMIT_RETRY_DELAY_MINUTES // 60} godz." in delivery.error_message


def test_a_rate_limited_wait_is_longer_than_a_transient_outage_wait():
    rate_limited_delivery = _pending_delivery("quota2@example.com")
    process_pending_email_deliveries(adapter=_ScriptedAdapter(_rate_limited()))
    rate_limited_delivery.refresh_from_db()

    outage_delivery = _pending_delivery("outage@example.com")
    process_pending_email_deliveries(adapter=_ScriptedAdapter(_server_error()))
    outage_delivery.refresh_from_db()

    assert rate_limited_delivery.scheduled_at > outage_delivery.scheduled_at


def test_a_resend_429_marks_the_outcome_as_rate_limited(monkeypatch):
    """The Resend adapter is the only source of a real 429 today."""
    from urllib.error import HTTPError

    def _raise_429(*args, **kwargs):
        raise HTTPError("https://api.resend.com/emails", 429, "Too Many Requests", {}, None)

    monkeypatch.setattr("apps.users.services.email_adapters.urllib.request.urlopen", _raise_429)

    outcome = ResendEmailAdapter("re_test_key", "no-reply@drively.pl").send(
        to="student@example.com", subject="Przypomnienie", body="tresc"
    )

    assert outcome.delivered is False
    assert outcome.retryable is True
    assert outcome.rate_limited is True


def test_a_waiting_message_is_left_alone_until_its_time():
    """The backoff is the point; a queue that ignores it is a retry storm."""

    _pending_delivery("waiting@example.com")
    adapter = _ScriptedAdapter(_rate_limited())
    process_pending_email_deliveries(adapter=adapter)

    counts = process_pending_email_deliveries(adapter=adapter)

    assert adapter.calls == 1
    assert counts == {
        "delivered": 0,
        "failed": 0,
        "skipped": 0,
        "retrying": 0,
        "remaining": 1,
        "waiting": 1,
    }


def test_the_message_goes_out_on_the_next_pass_after_the_wait():
    """The criterion of the row: a transient rejection costs a delay, not a message."""

    delivery = _pending_delivery("later@example.com")
    adapter = _ScriptedAdapter(_server_error(), DeliveryOutcome(delivered=True, message_id="msg-2"))

    process_pending_email_deliveries(adapter=adapter)
    _due_now(delivery)
    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert counts["delivered"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.DELIVERED
    assert delivery.provider_message_id == "msg-2"
    assert delivery.delivered_at is not None
    # A delivered row must not look scheduled, or the admin list lies about it.
    assert delivery.scheduled_at is None


def test_a_lasting_outage_ends_in_a_final_state_with_the_reason():
    delivery = _pending_delivery("down@example.com")
    adapter = _ScriptedAdapter(_server_error())

    for _ in range(MAX_DELIVERY_ATTEMPTS):
        _due_now(delivery)
        counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert adapter.calls == MAX_DELIVERY_ATTEMPTS
    assert counts == {
        "delivered": 0,
        "failed": 1,
        "skipped": 0,
        "retrying": 0,
        "remaining": 0,
        "waiting": 0,
    }
    assert delivery.status == UserNotificationDeliveryStatus.FAILED
    assert delivery_attempts(delivery) == MAX_DELIVERY_ATTEMPTS
    assert f"po {MAX_DELIVERY_ATTEMPTS} próbach" in delivery.error_message
    assert "500" in delivery.error_message
    assert delivery.scheduled_at is None


def test_a_rejected_message_is_not_asked_again():
    delivery = _pending_delivery("rejected@example.com")
    adapter = _ScriptedAdapter(
        DeliveryOutcome(delivered=False, error="Dostawca odrzucił wiadomość (HTTP 422).")
    )

    process_pending_email_deliveries(adapter=adapter)
    _due_now(delivery)
    process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert adapter.calls == 1
    assert delivery.status == UserNotificationDeliveryStatus.FAILED
    assert delivery_attempts(delivery) == 1
    # The message says what to fix, not how many times we tried.
    assert "próbach" not in delivery.error_message


@pytest.mark.parametrize(
    "refusal",
    [
        SMTPRecipientsRefused({"nieistnieje@example.com": (550, b"User unknown")}),
        SMTPSenderRefused(550, b"Sender rejected", "no-reply@drively.pl"),
    ],
)
def test_a_refused_address_ends_after_one_try_not_a_connection_retry(monkeypatch, refusal):
    """QA-MAIL-002: a permanent address rejection is "not this address", not "not now"."""

    def _refuse(self, fail_silently=False):
        raise refusal

    monkeypatch.setattr(EmailMultiAlternatives, "send", _refuse)

    outcome = SmtpEmailAdapter("no-reply@drively.pl").send(
        to="nieistnieje@example.com", subject="Reset hasła", body="tresc"
    )

    assert outcome.delivered is False
    assert outcome.retryable is False
    assert "połączyć" not in outcome.error
    assert "odrzucił" in outcome.error


@pytest.mark.parametrize(
    ("provider", "failure", "message"),
    [
        ("resend", URLError("Connection refused"), "Nie udało się połączyć z dostawcą poczty."),
        ("resend", TimeoutError("timed out"), "Nie udało się połączyć z dostawcą poczty."),
        ("smtp", OSError("Network is unreachable"), "Nie udało się połączyć z serwerem poczty."),
    ],
    ids=["resend-url-error", "resend-timeout", "smtp-os-error"],
)
def test_a_transport_failure_waits_for_another_try_instead_of_failing(
    monkeypatch, provider, failure, message
):
    """The commonest production mail failure is the network, not a refusal, and mail is the only road for invitations and password resets."""

    def _fail(*args, **kwargs):
        raise failure

    if provider == "resend":
        monkeypatch.setattr("apps.users.services.email_adapters.urllib.request.urlopen", _fail)
        adapter = ResendEmailAdapter("re_test_key", "no-reply@drively.pl")
    else:
        monkeypatch.setattr(EmailMultiAlternatives, "send", _fail)
        adapter = SmtpEmailAdapter("no-reply@drively.pl")

    outcome = adapter.send(to="student@example.com", subject="Zaproszenie", body="tresc")
    delivery = _pending_delivery("network@example.com")
    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert outcome.delivered is False
    assert outcome.retryable is True
    assert outcome.rate_limited is False
    assert outcome.error == message
    assert counts["retrying"] == 1
    assert counts["failed"] == 0
    assert delivery.status == UserNotificationDeliveryStatus.PENDING
    assert delivery.scheduled_at > timezone.now()
    assert message in delivery.error_message


# --- QA-MAIL-011: the suppression list is checked before every send --------


def _suppress(email, reason=EmailSuppressionReason.HARD_BOUNCE):
    return EmailSuppression.objects.create(
        email=email,
        reason=reason,
        source=EmailSuppressionSource.RESEND_WEBHOOK,
        suppressed_at=timezone.now(),
    )


def test_a_suppressed_recipient_is_skipped_without_calling_the_adapter():
    _suppress("bounced@example.com")
    delivery = _pending_delivery("bounced@example.com")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="never-sent"))

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert adapter.sent == []
    assert counts == {
        "delivered": 0,
        "failed": 0,
        "skipped": 1,
        "retrying": 0,
        "remaining": 0,
        "waiting": 0,
    }
    assert delivery.status == UserNotificationDeliveryStatus.SKIPPED
    assert "tłumień" in delivery.error_message


def test_a_released_suppression_no_longer_blocks_delivery():
    suppression = _suppress("recovered@example.com")
    suppression.released_at = timezone.now()
    suppression.save(update_fields=["released_at"])
    delivery = _pending_delivery("recovered@example.com")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg-recovered"))

    counts = process_pending_email_deliveries(adapter=adapter)

    delivery.refresh_from_db()
    assert counts["delivered"] == 1
    assert delivery.status == UserNotificationDeliveryStatus.DELIVERED
    assert is_suppressed("recovered@example.com") is False


def test_account_mail_is_blocked_for_a_suppressed_address(monkeypatch):
    """The same guard applies to registration and password reset, not only the queue."""
    _suppress("dead-mailbox@example.com")

    def _adapter_must_not_be_reached(**kwargs):
        raise AssertionError("get_email_adapter was reached for a suppressed recipient")

    monkeypatch.setattr(
        "apps.users.services.email_delivery.get_email_adapter",
        _adapter_must_not_be_reached,
    )

    with pytest.raises(EmailSuppressedError, match="nie odbiera poczty"):
        send_account_email(to="dead-mailbox@example.com", subject="Reset hasła", body="tresc")


def test_a_suppressed_address_raises_the_distinct_suppressed_error():
    """QA-MAIL-011: callers that need to answer enumeration-safely (password
    reset, e-mail verification) catch this apart from a plain channel outage.
    """
    _suppress("dead-mailbox@example.com")

    with pytest.raises(EmailSuppressedError):
        send_account_email(to="dead-mailbox@example.com", subject="Reset hasła", body="tresc")


def test_an_smtp_recipient_refusal_suppresses_the_address(monkeypatch):
    def _refuse(self, fail_silently=False):
        raise SMTPRecipientsRefused({"nieistnieje@example.com": (550, b"User unknown")})

    monkeypatch.setattr(EmailMultiAlternatives, "send", _refuse)

    outcome = SmtpEmailAdapter("no-reply@drively.pl").send(
        to="nieistnieje@example.com", subject="Reset hasła", body="tresc"
    )

    assert outcome.delivered is False
    suppression = EmailSuppression.objects.get(email="nieistnieje@example.com")
    assert suppression.reason == EmailSuppressionReason.HARD_BOUNCE
    assert suppression.source == EmailSuppressionSource.SMTP_INLINE
    assert is_suppressed("nieistnieje@example.com") is True


def test_a_transient_smtp_refusal_does_not_suppress_the_address(monkeypatch):
    """A 4xx (greylisting, a momentarily full mailbox) is "not now", not "not ever".

    `SMTPRecipientsRefused` fires for this too, and an unauthenticated caller
    can trigger one against any address through registration or password
    reset: suppressing on a transient code would let one greylisted attempt
    block a real address forever.
    """

    def _refuse(self, fail_silently=False):
        raise SMTPRecipientsRefused({"zajety@example.com": (450, b"Mailbox temporarily full")})

    monkeypatch.setattr(EmailMultiAlternatives, "send", _refuse)

    outcome = SmtpEmailAdapter("no-reply@drively.pl").send(
        to="zajety@example.com", subject="Reset hasła", body="tresc"
    )

    assert outcome.delivered is False
    assert not EmailSuppression.objects.filter(email="zajety@example.com").exists()
    assert is_suppressed("zajety@example.com") is False


def test_an_smtp_sender_refusal_does_not_suppress_the_recipient(monkeypatch):
    """Our own sender being rejected is a configuration bug, not a bounce."""

    def _refuse(self, fail_silently=False):
        raise SMTPSenderRefused(550, b"Sender rejected", "no-reply@drively.pl")

    monkeypatch.setattr(EmailMultiAlternatives, "send", _refuse)

    outcome = SmtpEmailAdapter("no-reply@drively.pl").send(
        to="niewinny@example.com", subject="Reset hasła", body="tresc"
    )

    assert outcome.delivered is False
    assert not EmailSuppression.objects.filter(email="niewinny@example.com").exists()


# ---------------------------------------------------------------------------
# QA-10: what the notification e-mail carries, and what the drain reports.
# ---------------------------------------------------------------------------


def test_the_notification_e_mail_carries_its_link_and_a_way_out(settings):
    """The inbox row has a link; the e-mail used to drop it (QA-10).

    A trailing slash on the app address must not double up in the link, and
    both bodies must name the screen that switches this channel off.
    """
    settings.FRONTEND_APP_URL = "https://app.drively.pl/"
    _pending_delivery(action_url="/kursy/abc", action_label="Zobacz kurs")
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_link"))

    process_pending_email_deliveries(adapter=adapter)

    sent = adapter.sent[0]
    assert sent["subject"] == "Przypomnienie"
    assert sent["body"].startswith(f"{BRAND_NAME}\n\nPrzypomnienie\n\nJutro masz jazdę o 16:00.")
    assert "\n\nhttps://app.drively.pl/kursy/abc\n\n" in sent["body"]
    assert sent["body"].endswith("Profil > Preferencje: https://app.drively.pl/profil/preferencje")
    assert 'href="https://app.drively.pl/kursy/abc"' in sent["html"]
    assert ">Zobacz kurs</a>" in sent["html"]
    assert "https://app.drively.pl/profil/preferencje" in sent["html"]
    assert "app.drively.pl//" not in sent["body"] + sent["html"]


def test_a_notification_without_a_link_gets_the_footer_and_no_button():
    """A message that only informs has nowhere to send the reader."""
    _pending_delivery()
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_plain"))

    process_pending_email_deliveries(adapter=adapter)

    sent = adapter.sent[0]
    assert sent["body"].count("http://localhost:3001") == 1
    assert "profil/preferencje" in sent["body"]
    assert "<a href=" not in sent["html"]
    assert OPEN_IN_APP_LABEL not in sent["html"]


def test_the_smtp_message_id_is_minted_on_the_sender_s_domain(mailoutbox):
    """Left to Django the id carries the container's hostname (QA-10)."""
    outcome = SmtpEmailAdapter("Drively <no-reply@drively.pl>").send(
        to="student@example.com", subject="Przypomnienie", body="tresc"
    )

    message_id = mailoutbox[0].extra_headers["Message-ID"]
    assert message_id.endswith("@drively.pl>")
    assert outcome.message_id == message_id


def test_the_resend_message_id_is_minted_on_the_sender_s_domain(monkeypatch):
    import json
    from contextlib import nullcontext
    from io import BytesIO

    requests = []

    def _accept(request, timeout):
        requests.append(request)
        return nullcontext(BytesIO(b'{"id": "re_1"}'))

    monkeypatch.setattr("apps.users.services.email_adapters.urllib.request.urlopen", _accept)

    outcome = ResendEmailAdapter("re_test_key", "Drively <no-reply@drively.pl>").send(
        to="student@example.com", subject="Przypomnienie", body="tresc", html="<p>tresc</p>"
    )

    payload = json.loads(requests[0].data)
    assert outcome.message_id == "re_1"
    assert payload["headers"]["Message-ID"].endswith("@drively.pl>")
    assert payload["html"] == "<p>tresc</p>"


def test_a_sender_without_an_address_falls_back_to_the_host_name():
    from django.core.mail.utils import DNS_NAME

    from apps.users.services.email_adapters import message_id_domain

    assert message_id_domain("Drively <no-reply@drively.pl>") == "drively.pl"
    assert message_id_domain("Drively") == str(DNS_NAME)


def test_the_report_counts_what_the_batch_cap_left_for_the_next_pass():
    """A backlog beyond the batch is not waiting on anything, yet it is not done."""
    from apps.users.services.email_delivery import DELIVERY_BATCH_SIZE

    user = create_user("backlog@example.com")
    notifications = UserNotification.objects.bulk_create(
        UserNotification(user=user, title=f"Wiadomość {index}", message="Treść.")
        for index in range(DELIVERY_BATCH_SIZE + 1)
    )
    UserNotificationDelivery.objects.bulk_create(
        UserNotificationDelivery(
            notification=notification,
            channel=UserNotificationDeliveryChannel.EMAIL,
            status=UserNotificationDeliveryStatus.PENDING,
        )
        for notification in notifications
    )
    adapter = _RecordingAdapter(DeliveryOutcome(delivered=True, message_id="msg_batch"))

    counts = process_pending_email_deliveries(adapter=adapter)

    assert counts["delivered"] == DELIVERY_BATCH_SIZE
    assert counts["remaining"] == 1
    assert counts["waiting"] == 0


def test_the_command_reports_the_queue_in_words(monkeypatch):
    from io import StringIO

    from django.core.management import call_command

    _pending_delivery("busy@example.com")
    monkeypatch.setattr(
        "apps.users.services.email_delivery.get_email_adapter",
        lambda: _ScriptedAdapter(_rate_limited()),
    )
    out = StringIO()

    call_command("deliver_notification_emails", stdout=out)

    report = out.getvalue()
    assert "odłożone do ponowienia: 1" in report
    assert "W kolejce zostaje: 1" in report
    assert "z tego czeka na kolejną próbę: 1" in report
