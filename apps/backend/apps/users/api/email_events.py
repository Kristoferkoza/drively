"""The address configured in the Resend dashboard's webhook settings (QA-MAIL-011).

Answers `204` for anything it could attribute to a known signature, even an
event it goes on to ignore, and `403` only for a signature that does not
check out - the same one-answer-for-every-rejection-reason shape as the
payment webhooks (`apps/payments/views/webhooks.py`), so a probe cannot learn
which check failed.
"""

import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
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
    # The default anonymous throttle (100/day) is sized for a human hitting
    # the API from one browser, not for a provider whose webhook infra shares
    # a handful of egress IPs across every account it serves. Capping this
    # endpoint at that rate would silently start dropping bounce/complaint
    # events past the first hundred each day - the exact failure QA-MAIL-011
    # exists to fix - and the signature check above is what stands in for
    # authentication here, not the throttle.
    throttle_classes = ()

    def post(self, request):
        # The raw body is read before `request.data`, because the signature
        # covers the raw bytes and Django refuses to hand over the body once
        # the stream has been parsed (same reason as `payments/views/webhooks.py`).
        body = request.body
        if not verify_resend_webhook_signature(headers=request.META, body=body):
            log_event(
                logger,
                "email_provider_event.signature_rejected",
                level=logging.WARNING,
                provider=EmailProvider.RESEND,
            )
            return Response(
                {"detail": "Nieprawidłowy podpis zdarzenia dostawcy poczty."},
                status=status.HTTP_403_FORBIDDEN,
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
