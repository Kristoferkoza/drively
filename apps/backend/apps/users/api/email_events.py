"""The address configured in the Resend dashboard's webhook settings.

`204` for anything it can attribute to a known signature, even an event it ignores, and `403` only for a signature that does not check out, the same one answer per rejection the payment webhooks give, so a probe cannot learn which check failed.
"""

import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event
from apps.users.models.email_events import EmailProvider
from apps.users.providers.resend import verify_resend_webhook_signature
from apps.users.serializers.email_events import ResendWebhookEventSerializer
from apps.users.services.email_suppression import record_email_provider_event

logger = logging.getLogger(EVENTS_LOGGER)


@extend_schema(request=ResendWebhookEventSerializer, responses={204: None})
class ResendEmailWebhookView(APIView):
    permission_classes = (AllowAny,)
    # The anonymous throttle is sized for a person in a browser, not a provider
    # sharing a handful of egress addresses, and capping this endpoint would
    # drop the very events it exists to receive; the signature check is the gate.
    throttle_classes = ()

    def post(self, request):
        # The raw body is read before `request.data`, because the signature
        # covers the raw bytes and Django refuses to hand over the body once
        # the stream has been parsed (same reason as `payments/api/webhooks.py`).
        body = request.body
        if not verify_resend_webhook_signature(headers=request.META, body=body):
            log_event(
                logger,
                "email_provider_event.signature_rejected",
                level=logging.WARNING,
                provider=EmailProvider.RESEND,
            )
            raise PermissionDenied(
                "Nieprawidłowy podpis zdarzenia dostawcy poczty.", code="invalid_provider_signature"
            )

        # Shape is checked only after attribution: a message we cannot
        # attribute is not worth telling anybody why it was malformed.
        serializer = ResendWebhookEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        record_email_provider_event(
            provider=EmailProvider.RESEND,
            provider_event_id=request.META.get("HTTP_SVIX_ID", ""),
            **serializer.validated_data,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
