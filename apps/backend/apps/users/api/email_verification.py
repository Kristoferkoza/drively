from django.conf import settings
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import describe_link_lifetime, send_email_verification_message
from apps.users.exceptions import EmailUnavailable
from apps.users.serializers.api_responses import DetailResponseSerializer
from apps.users.serializers.auth import (
    EmailVerificationConfirmSerializer,
    EmailVerificationRequestSerializer,
)
from apps.users.services.email_adapters import EmailDeliveryError, EmailSuppressedError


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
            ),
            "linkLifetime": describe_link_lifetime(),
        }

        if not user:
            return Response(data, status=status.HTTP_200_OK)

        if user.email_verified_at:
            # Only the account's own session learns this; a stranger naming an address gets
            # the sentence an unknown one gets, or the page answers who has an account.
            if not request.user.is_authenticated:
                return Response(data, status=status.HTTP_200_OK)
            return Response(
                {"detail": "Adres e-mail jest już potwierdzony."},
                status=status.HTTP_200_OK,
            )

        try:
            verification_url = send_email_verification_message(user)
        except EmailSuppressedError:
            # Suppression is a stable fact about this address rather than an
            # outage, so a 503 only when an account exists would turn the list
            # into an existence oracle.
            return Response(data, status=status.HTTP_200_OK)
        except EmailDeliveryError:
            raise EmailUnavailable from None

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
