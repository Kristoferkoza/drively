from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from ..choices import PaymentProvider
from ..providers import get_provider_adapter
from ..serializers import PaymentDemoWebhookSerializer, PaymentProviderEventSerializer


@extend_schema(
    request=PaymentDemoWebhookSerializer,
    responses=PaymentProviderEventSerializer,
)
class PaymentDemoWebhookView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        # The raw body is read before `request.data`, because a signature over a
        # re-serialised payload signs our own formatting, not what was sent - and
        # Django refuses to hand over the body once the stream has been parsed.
        signature = request.META.get("HTTP_X_DRIVELY_DEMO_SIGNATURE", "")
        body = request.body
        # This route is the demo operator's own, so it names its adapter rather
        # than the configured one: a stack switched to a real provider must not
        # start accepting demo-signed events.
        provider = get_provider_adapter(PaymentProvider.DEMO)
        # One answer for a bad digest, a stale timestamp and a replay: which
        # check refused is exactly what someone probing the endpoint wants told.
        if not provider.verify_webhook_signature(header=signature, body=body):
            return Response(
                {"detail": "Nieprawidłowy podpis zdarzenia operatora."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = PaymentDemoWebhookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        response_serializer = PaymentProviderEventSerializer(event)
        return Response(response_serializer.data)
