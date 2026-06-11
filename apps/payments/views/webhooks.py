from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from ..demo_provider import verify_demo_webhook_signature
from ..serializers import PaymentDemoWebhookSerializer, PaymentProviderEventSerializer


class PaymentDemoWebhookView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        signature = request.META.get("HTTP_X_DRIVELY_DEMO_SIGNATURE", "")
        if not verify_demo_webhook_signature(signature):
            return Response(
                {"detail": "Nieprawidłowy podpis zdarzenia operatora."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = PaymentDemoWebhookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        response_serializer = PaymentProviderEventSerializer(event)
        return Response(response_serializer.data)
