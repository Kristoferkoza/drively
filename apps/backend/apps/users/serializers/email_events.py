"""Validates and reshapes a Resend webhook body (QA-MAIL-011).

Resend's payload nests everything under `data`, and the shape of `data`
differs by `type`: an `email.*` event carries `data.to` (a list; we always
send to exactly one recipient, so the first entry is the one we sent to) and
`data.email_id`, while a `suppression.*` event carries `data.email` directly
and no `email_id`, because it is not about one message. Both are normalised
here so `record_email_provider_event` only ever sees one shape.

Field names (`type`, `data`) are the provider's, not ours, the same reason
`Przelewy24NotificationSerializer` keeps its fields camelCase: renaming them
would describe a payload nobody sends. The signature is checked before this
ever runs (`api/email_events.py`), so this only answers whether an attributed
message is also well formed.
"""

from rest_framework import serializers

# Match the column widths in `apps.users.models.email_events.EmailProviderEvent`:
# a value straight from the wire that ran over one of these would otherwise
# hit the database as an unhandled error instead of just being truncated.
_RECIPIENT_MAX_LENGTH = 254
_PROVIDER_MESSAGE_ID_MAX_LENGTH = 255
_BOUNCE_FIELD_MAX_LENGTH = 32


def _clamped(value: str, max_length: int) -> str:
    return value[:max_length]


class ResendWebhookEventSerializer(serializers.Serializer):
    type = serializers.CharField(max_length=40)
    data = serializers.DictField(required=False, default=dict)

    def validate(self, attrs):
        event_type = attrs["type"]
        data = attrs.get("data") or {}
        bounce = data.get("bounce")
        bounce = bounce if isinstance(bounce, dict) else {}
        recipients = data.get("to")
        recipients = recipients if isinstance(recipients, list) else []
        recipient = str(recipients[0]) if recipients else str(data.get("email", "") or "")

        return {
            "event_type": event_type,
            "recipient": _clamped(recipient, _RECIPIENT_MAX_LENGTH),
            "provider_message_id": _clamped(
                str(data.get("email_id", "")), _PROVIDER_MESSAGE_ID_MAX_LENGTH
            ),
            "bounce_type": _clamped(str(bounce.get("type", "")), _BOUNCE_FIELD_MAX_LENGTH),
            "bounce_subtype": _clamped(str(bounce.get("subType", "")), _BOUNCE_FIELD_MAX_LENGTH),
            # The full, untouched body: the audit trail `EmailProviderEvent`
            # exists for, not a re-serialisation of what we parsed out of it.
            "payload": self.initial_data,
        }
