import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event

from ..checkout_lifecycle import process_przelewy24_notification
from ..choices import PaymentProvider
from ..providers import get_provider_adapter
from ..serializers import (
    PaymentDemoWebhookSerializer,
    PaymentProviderEventSerializer,
    Przelewy24NotificationSerializer,
)

logger = logging.getLogger(EVENTS_LOGGER)


@extend_schema(
    request=PaymentDemoWebhookSerializer,
    responses=PaymentProviderEventSerializer,
)
class PaymentDemoWebhookView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        # The raw body is read before `request.data`: a re-serialised payload
        # signs our own formatting, and Django refuses the body once parsed. The
        # header spells the brand out because it is a wire name.
        signature = request.META.get("HTTP_X_DRIVELY_DEMO_SIGNATURE", "")
        body = request.body
        # This route is the demo operator's own, so it names its adapter rather
        # than the configured one: a stack switched to a real provider must not
        # start accepting demo-signed events.
        provider = get_provider_adapter(PaymentProvider.DEMO)
        # One answer for a bad digest, a stale timestamp and a replay: which
        # check refused is exactly what someone probing the endpoint wants told.
        if not provider.verify_webhook_signature(header=signature, body=body):
            log_event(
                logger,
                "provider_event.signature_rejected",
                level=logging.WARNING,
                provider=PaymentProvider.DEMO,
            )
            raise PermissionDenied(
                "Nieprawidłowy podpis zdarzenia operatora.", code="invalid_provider_signature"
            )

        serializer = PaymentDemoWebhookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        response_serializer = PaymentProviderEventSerializer(event)
        return Response(response_serializer.data)


@extend_schema(
    request=Przelewy24NotificationSerializer,
    responses={204: None},
)
class Przelewy24NotificationView(APIView):
    """The address Przelewy24 is given as `urlStatus`.

    `204` on success, the operator reading the status code and nothing else, and one answer for every rejection: which check refused is what a probe wants told.
    """

    permission_classes = (AllowAny,)

    def post(self, request):
        # Read before `request.data`: a signature over a re-serialised payload
        # signs our own formatting, and Django refuses the body once parsed.
        body = request.body
        provider = get_provider_adapter(PaymentProvider.PRZELEWY24)
        if not provider.verify_webhook_signature(header="", body=body):
            log_event(
                logger,
                "provider_event.signature_rejected",
                level=logging.WARNING,
                provider=PaymentProvider.PRZELEWY24,
            )
            raise PermissionDenied(
                "Nieprawidłowy podpis zdarzenia operatora.", code="invalid_provider_signature"
            )

        # Shape is checked only after attribution: a message we cannot attribute
        # is not worth telling anybody why it was malformed.
        serializer = Przelewy24NotificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # A refusal here answers 400, which is what stops the operator
        # retrying forever a message we will never be able to process.
        process_przelewy24_notification(serializer.validated_data)

        return Response(status=status.HTTP_204_NO_CONTENT)
