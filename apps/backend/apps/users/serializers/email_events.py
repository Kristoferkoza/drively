"""Validates and reshapes a Resend webhook body.

The shape of `data` differs by `type`, an `email.*` event carrying a recipient list and a message id where a `suppression.*` event carries the address alone, so both are normalised here into one shape; the field names stay the provider's, renaming them describing a payload nobody sends.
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
    data = serializers.DictField(required=False, default=dict)  # type: ignore[assignment]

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
