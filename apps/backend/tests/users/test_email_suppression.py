"""QA-MAIL-011: the Resend bounce/complaint webhook and the suppression list.

Three layers, tested separately:

* `verify_resend_webhook_signature` (Svix HMAC) - a pinned vector and its
  failure modes, the same shape as `test_przelewy24_adapter.py`.
* `record_email_provider_event` - the event-to-effect mapping and the soft
  failure escalation, called directly so a mapping case does not also have to
  compute a valid signature to be exercised.
* The endpoint itself (`ResendEmailWebhookView`) - wiring, idempotency across
  a Svix retry, and that a rejected signature saves nothing at all.
"""

import base64
import hashlib
import hmac
import json
import time

import pytest
from django.contrib import admin
from django.test import override_settings
from rest_framework.test import APIClient

from apps.users.admin.email_events import EmailProviderEventAdmin
from apps.users.api.email_events import ResendEmailWebhookView
from apps.users.models.email_events import (
    EmailProvider,
    EmailProviderEvent,
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from apps.users.providers.resend import verify_resend_webhook_signature
from apps.users.serializers.email_events import ResendWebhookEventSerializer
from apps.users.services.email_suppression import (
    SOFT_FAILURE_THRESHOLD,
    is_suppressed,
    record_email_provider_event,
)

pytestmark = pytest.mark.django_db

WEBHOOK_URL = "/api/v1/auth/email-events/resend/"
WEBHOOK_SECRET = "whsec_" + base64.b64encode(b"a-test-signing-key-000000000000").decode()


def _sign(*, svix_id: str, timestamp: int, body: bytes, secret: str = WEBHOOK_SECRET) -> str:
    key = base64.b64decode(secret.removeprefix("whsec_"))
    signed_content = f"{svix_id}.{timestamp}.".encode() + body
    digest = base64.b64encode(hmac.new(key, signed_content, hashlib.sha256).digest()).decode()
    return f"v1,{digest}"


def _headers(*, svix_id: str, timestamp: int, signature: str) -> dict:
    return {
        "HTTP_SVIX_ID": svix_id,
        "HTTP_SVIX_TIMESTAMP": str(timestamp),
        "HTTP_SVIX_SIGNATURE": signature,
    }


def _post(payload, *, svix_id="msg_1", timestamp=None, signature=None):
    body = json.dumps(payload).encode()
    ts = int(time.time()) if timestamp is None else timestamp
    sig = signature if signature is not None else _sign(svix_id=svix_id, timestamp=ts, body=body)
    return APIClient().post(
        WEBHOOK_URL,
        data=body,
        content_type="application/json",
        **_headers(svix_id=svix_id, timestamp=ts, signature=sig),
    )


def _bounced_payload(email="bounced@example.com", message_id="msg-a"):
    return {
        "type": "email.bounced",
        "data": {
            "email_id": message_id,
            "to": [email],
            "bounce": {"type": "Permanent", "subType": "General"},
        },
    }


# --- signature verification (apps.users.providers.resend) ------------------


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_a_genuine_signature_is_accepted():
    body = json.dumps(_bounced_payload()).encode()
    timestamp = int(time.time())
    headers = _headers(
        svix_id="msg_1",
        timestamp=timestamp,
        signature=_sign(svix_id="msg_1", timestamp=timestamp, body=body),
    )

    assert verify_resend_webhook_signature(headers=headers, body=body) is True


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_a_signature_from_another_key_is_refused():
    body = json.dumps(_bounced_payload()).encode()
    timestamp = int(time.time())
    other_secret = "whsec_" + base64.b64encode(b"a-different-key-0000000000000000").decode()
    headers = _headers(
        svix_id="msg_1",
        timestamp=timestamp,
        signature=_sign(svix_id="msg_1", timestamp=timestamp, body=body, secret=other_secret),
    )

    assert verify_resend_webhook_signature(headers=headers, body=body) is False


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_editing_the_body_after_signing_invalidates_the_signature():
    body = json.dumps(_bounced_payload()).encode()
    timestamp = int(time.time())
    signature = _sign(svix_id="msg_1", timestamp=timestamp, body=body)
    tampered = body.replace(b"bounced@example.com", b"someone-else@example.com")

    headers = _headers(svix_id="msg_1", timestamp=timestamp, signature=signature)
    assert verify_resend_webhook_signature(headers=headers, body=tampered) is False


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_a_timestamp_older_than_the_tolerance_is_refused():
    body = json.dumps(_bounced_payload()).encode()
    stale_timestamp = int(time.time()) - 301
    headers = _headers(
        svix_id="msg_1",
        timestamp=stale_timestamp,
        signature=_sign(svix_id="msg_1", timestamp=stale_timestamp, body=body),
    )

    assert verify_resend_webhook_signature(headers=headers, body=body) is False


@override_settings(RESEND_WEBHOOK_SECRET="")
def test_without_a_configured_secret_nothing_verifies():
    body = json.dumps(_bounced_payload()).encode()
    timestamp = int(time.time())
    headers = _headers(
        svix_id="msg_1",
        timestamp=timestamp,
        signature=_sign(svix_id="msg_1", timestamp=timestamp, body=body),
    )

    assert verify_resend_webhook_signature(headers=headers, body=body) is False


@pytest.mark.parametrize(
    "headers",
    [
        {"HTTP_SVIX_ID": "", "HTTP_SVIX_TIMESTAMP": "1", "HTTP_SVIX_SIGNATURE": "v1,x"},
        {"HTTP_SVIX_ID": "msg_1", "HTTP_SVIX_TIMESTAMP": "", "HTTP_SVIX_SIGNATURE": "v1,x"},
        {"HTTP_SVIX_ID": "msg_1", "HTTP_SVIX_TIMESTAMP": "1", "HTTP_SVIX_SIGNATURE": ""},
        {
            "HTTP_SVIX_ID": "msg_1",
            "HTTP_SVIX_TIMESTAMP": "not-a-number",
            "HTTP_SVIX_SIGNATURE": "v1,x",
        },
        # `float()` parses "nan" without raising, and `abs(now - nan)` is
        # always `False`, which would skip the replay window entirely.
        {"HTTP_SVIX_ID": "msg_1", "HTTP_SVIX_TIMESTAMP": "nan", "HTTP_SVIX_SIGNATURE": "v1,x"},
        {"HTTP_SVIX_ID": "msg_1", "HTTP_SVIX_TIMESTAMP": "inf", "HTTP_SVIX_SIGNATURE": "v1,x"},
    ],
    ids=[
        "no-id",
        "no-timestamp",
        "no-signature",
        "unparsable-timestamp",
        "nan-timestamp",
        "inf-timestamp",
    ],
)
@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_a_header_that_is_not_a_signature_is_refused(headers):
    assert verify_resend_webhook_signature(headers=headers, body=b"{}") is False


# --- serializer robustness against a malformed (but signed) payload --------


def test_the_serializer_tolerates_a_non_dict_bounce_and_a_non_list_to():
    """Signed does not mean well-typed: a shape Resend never documented must
    not turn into an unhandled 500 for whoever holds the webhook secret.
    """
    serializer = ResendWebhookEventSerializer(
        data={"type": "email.bounced", "data": {"to": "not-a-list", "bounce": "not-a-dict"}}
    )

    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["bounce_type"] == ""
    assert serializer.validated_data["bounce_subtype"] == ""


def test_the_serializer_clamps_an_oversized_recipient_to_the_column_width():
    long_local_part = "a" * 300
    serializer = ResendWebhookEventSerializer(
        data={
            "type": "email.bounced",
            "data": {"to": [f"{long_local_part}@example.com"]},
        }
    )

    assert serializer.is_valid(), serializer.errors
    assert len(serializer.validated_data["recipient"]) == 254


# --- event-to-effect mapping (apps.users.services.email_suppression) -------


def test_a_bounce_suppresses_the_address_from_the_first_event():
    event = record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-1",
        event_type="email.bounced",
        recipient="Bounced@Example.com",
        provider_message_id="msg-a",
    )

    assert event.recipient == "Bounced@Example.com"
    suppression = EmailSuppression.objects.get(email="bounced@example.com")
    assert suppression.reason == EmailSuppressionReason.HARD_BOUNCE
    assert suppression.source == EmailSuppressionSource.RESEND_WEBHOOK
    assert suppression.last_event == event
    assert is_suppressed("bounced@example.com") is True
    # Case and surrounding whitespace must not hide an active suppression.
    assert is_suppressed("  BOUNCED@example.com  ") is True


def test_a_complaint_suppresses_the_address_from_the_first_event():
    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-1",
        event_type="email.complained",
        recipient="angry@example.com",
    )

    suppression = EmailSuppression.objects.get(email="angry@example.com")
    assert suppression.reason == EmailSuppressionReason.COMPLAINT


def test_the_same_event_id_delivered_twice_is_processed_once():
    """A Svix retry of the same delivery attempt must not double the effect."""
    kwargs = {
        "provider": EmailProvider.RESEND,
        "provider_event_id": "evt-retry",
        "event_type": "email.bounced",
        "recipient": "retried@example.com",
    }

    first = record_email_provider_event(**kwargs)
    second = record_email_provider_event(**kwargs)

    assert first.pk == second.pk
    assert EmailProviderEvent.objects.filter(provider_event_id="evt-retry").count() == 1
    assert EmailSuppression.objects.filter(email="retried@example.com").count() == 1


def test_three_distinct_delayed_messages_suppress_only_after_the_third():
    recipient = "flaky@example.com"
    assert SOFT_FAILURE_THRESHOLD == 3

    for index in range(1, SOFT_FAILURE_THRESHOLD):
        record_email_provider_event(
            provider=EmailProvider.RESEND,
            provider_event_id=f"evt-delayed-{index}",
            event_type="email.delivery_delayed",
            recipient=recipient,
            provider_message_id=f"message-{index}",
        )
        assert is_suppressed(recipient) is False

    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id=f"evt-delayed-{SOFT_FAILURE_THRESHOLD}",
        event_type="email.delivery_delayed",
        recipient=recipient,
        provider_message_id=f"message-{SOFT_FAILURE_THRESHOLD}",
    )

    suppression = EmailSuppression.objects.get(email=recipient)
    assert suppression.reason == EmailSuppressionReason.REPEATED_SOFT_FAILURE
    assert is_suppressed(recipient) is True


def test_repeated_delays_for_the_same_message_count_as_one():
    recipient = "one-slow-message@example.com"

    for index in range(SOFT_FAILURE_THRESHOLD):
        record_email_provider_event(
            provider=EmailProvider.RESEND,
            provider_event_id=f"evt-same-message-{index}",
            event_type="email.delivery_delayed",
            recipient=recipient,
            # Same message retrying its own delivery, not a different message.
            provider_message_id="message-same",
        )

    assert is_suppressed(recipient) is False


def test_a_confirmed_delivery_resets_the_soft_failure_streak():
    recipient = "recovered@example.com"

    for index in range(SOFT_FAILURE_THRESHOLD - 1):
        record_email_provider_event(
            provider=EmailProvider.RESEND,
            provider_event_id=f"evt-before-{index}",
            event_type="email.delivery_delayed",
            recipient=recipient,
            provider_message_id=f"before-{index}",
        )

    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-delivered",
        event_type="email.delivered",
        recipient=recipient,
        provider_message_id="before-last",
    )

    # Fewer than the threshold after the reset: the pre-delivery delays must
    # not still be counted toward this streak.
    for index in range(SOFT_FAILURE_THRESHOLD - 1):
        record_email_provider_event(
            provider=EmailProvider.RESEND,
            provider_event_id=f"evt-after-{index}",
            event_type="email.delivery_delayed",
            recipient=recipient,
            provider_message_id=f"after-{index}",
        )

    assert is_suppressed(recipient) is False

    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-after-final",
        event_type="email.delivery_delayed",
        recipient=recipient,
        provider_message_id="after-final",
    )

    assert is_suppressed(recipient) is True


def test_suppression_removed_lifts_an_existing_suppression():
    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-bounce",
        event_type="email.bounced",
        recipient="fixed@example.com",
    )
    assert is_suppressed("fixed@example.com") is True

    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-unsuppress",
        event_type="suppression.removed",
        recipient="fixed@example.com",
    )

    assert is_suppressed("fixed@example.com") is False
    suppression = EmailSuppression.objects.get(email="fixed@example.com")
    assert suppression.released_at is not None


def test_a_manually_added_suppression_is_recorded_once():
    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-manual",
        event_type="suppression.added",
        recipient="manual@example.com",
        payload={"data": {"email": "manual@example.com", "origin": "manual"}},
    )

    suppression = EmailSuppression.objects.get(email="manual@example.com")
    assert suppression.reason == EmailSuppressionReason.MANUAL


def test_a_suppression_added_confirming_a_bounce_has_no_extra_effect():
    """`origin=bounce` is a confirmation of `email.bounced`, not a new source."""
    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-bounce",
        event_type="email.bounced",
        recipient="already-bounced@example.com",
    )
    record_email_provider_event(
        provider=EmailProvider.RESEND,
        provider_event_id="evt-suppression-confirm",
        event_type="suppression.added",
        recipient="already-bounced@example.com",
        payload={"data": {"email": "already-bounced@example.com", "origin": "bounce"}},
    )

    suppression = EmailSuppression.objects.get(email="already-bounced@example.com")
    assert suppression.reason == EmailSuppressionReason.HARD_BOUNCE


def test_is_suppressed_is_false_for_an_address_never_seen():
    assert is_suppressed("never-seen@example.com") is False
    assert is_suppressed("") is False


# --- the endpoint itself (wiring, idempotency, rejection) -------------------


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_the_endpoint_accepts_a_genuine_bounce_and_suppresses_the_address():
    response = _post(_bounced_payload(email="webhook-bounce@example.com"), svix_id="evt-webhook-1")

    assert response.status_code == 200
    assert EmailProviderEvent.objects.filter(provider_event_id="evt-webhook-1").exists()
    assert is_suppressed("webhook-bounce@example.com") is True


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_the_endpoint_refuses_a_forged_signature_and_saves_nothing():
    response = _post(
        _bounced_payload(email="forged@example.com"),
        svix_id="evt-forged",
        signature="v1,not-a-real-signature",
    )

    assert response.status_code == 403
    assert not EmailProviderEvent.objects.filter(provider_event_id="evt-forged").exists()
    assert is_suppressed("forged@example.com") is False


@override_settings(RESEND_WEBHOOK_SECRET="")
def test_the_endpoint_refuses_everything_without_a_configured_secret():
    response = _post(_bounced_payload(email="no-secret@example.com"), svix_id="evt-no-secret")

    assert response.status_code == 403
    assert not EmailProviderEvent.objects.exists()


@override_settings(RESEND_WEBHOOK_SECRET=WEBHOOK_SECRET)
def test_a_retried_delivery_from_the_provider_is_processed_once():
    """Svix re-signs a retry with a fresh timestamp but keeps the same id."""
    payload = _bounced_payload(email="retried-over-http@example.com")
    now = int(time.time())

    first = _post(payload, svix_id="evt-retry-http", timestamp=now - 2)
    second = _post(payload, svix_id="evt-retry-http", timestamp=now - 1)

    assert first.status_code == 200
    assert second.status_code == 200
    assert EmailProviderEvent.objects.filter(provider_event_id="evt-retry-http").count() == 1


def test_the_endpoint_is_not_capped_by_the_default_anonymous_throttle():
    """Svix's webhook infra shares a handful of egress IPs across every
    account it serves; the default 100/day anonymous throttle is sized for a
    human in a browser and would silently start dropping bounce events past
    the first hundred each day, the exact failure QA-MAIL-011 exists to fix.
    """
    assert ResendEmailWebhookView.throttle_classes == ()


# --- admin (read-only audit log) --------------------------------------------


def test_the_provider_event_admin_is_never_added_or_changed_by_hand():
    model_admin = EmailProviderEventAdmin(EmailProviderEvent, admin.site)

    assert model_admin.has_add_permission(request=None) is False
    assert model_admin.has_change_permission(request=None) is False
