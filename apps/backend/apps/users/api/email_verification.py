from django.conf import settings
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import EMAIL_UNAVAILABLE_DETAIL, send_email_verification_message
from apps.users.serializers.api_responses import DetailResponseSerializer
from apps.users.serializers.auth import (
    EmailVerificationConfirmSerializer,
    EmailVerificationRequestSerializer,
)
from apps.users.services.email_delivery import EmailDeliveryError, EmailSuppressedError


@extend_schema(
    request=EmailVerificationRequestSerializer,
    responses={200: DetailResponseSerializer, 503: DetailResponseSerializer},
)
class EmailVerificationRequestView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "email_verify"

    def post(self, request):
        serializer = EmailVerificationRequestSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        user = request.user if request.user.is_authenticated else serializer.get_user()
        data = {
            "detail": (
                "Jeśli konto z podanym adresem e-mail istnieje i wymaga "
                "weryfikacji, wysłaliśmy link potwierdzający."
            )
        }

        if not user:
            return Response(data, status=status.HTTP_200_OK)

        if user.email_verified_at:
            return Response(
                {"detail": "Adres e-mail jest już potwierdzony."},
                status=status.HTTP_200_OK,
            )

        try:
            verification_url = send_email_verification_message(user)
        except EmailSuppressedError:
            # QA-MAIL-011: suppression is a stable fact about this exact
            # address, not a transient outage. Answering 503 only when an
            # account exists would turn the suppression list into an
            # account-existence oracle, exactly what the neutral response
            # above already exists to prevent.
            return Response(data, status=status.HTTP_200_OK)
        except EmailDeliveryError:
            return Response(
                {"detail": EMAIL_UNAVAILABLE_DETAIL},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        if settings.EMAIL_DEBUG_LINKS:
            data["debugEmailVerificationUrl"] = verification_url
        return Response(data, status=status.HTTP_200_OK)


@extend_schema(request=EmailVerificationConfirmSerializer, responses={204: None})
class EmailVerificationConfirmView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "email_verify_confirm"

    def post(self, request):
        serializer = EmailVerificationConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
