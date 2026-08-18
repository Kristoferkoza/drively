from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import (
    EMAIL_UNAVAILABLE_DETAIL,
    REGISTRATION_PENDING_DETAIL,
    send_email_verification_message,
    send_existing_account_notice,
)
from apps.users.serializers.auth import (
    EmailTokenObtainPairSerializer,
    EmailVerifiedTokenRefreshSerializer,
    LogoutSerializer,
    RegisterSerializer,
)
from apps.users.services.email_delivery import EmailDeliveryError
from apps.users.throttling import LoginEmailRateThrottle

User = get_user_model()

REGISTRATION_RESPONSE_SCHEMA = inline_serializer(
    name="RegistrationAccepted",
    fields={"detail": serializers.CharField()},
)


@extend_schema(
    responses={
        201: REGISTRATION_RESPONSE_SCHEMA,
        503: REGISTRATION_RESPONSE_SCHEMA,
    }
)
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        try:
            existing = User.objects.filter(email__iexact=email).first()
            if existing is not None:
                # Enumeration-safe: an address that already has an account gets
                # the same 201 as a new one, and the real owner is nudged to log
                # in, so the endpoint never confirms who is registered here.
                send_existing_account_notice(existing)
                return self._pending_response(None)

            # The account and the message that unlocks it stand or fall
            # together. Keeping an account whose owner never got the link, on
            # an address that can no longer be registered, is a worse state
            # than no account at all.
            with transaction.atomic():
                user = serializer.save()
                verification_url = send_email_verification_message(user)
        except IntegrityError:
            # A concurrent registration won the race between the existence check
            # and save(); stay indistinguishable rather than leaking a 500.
            return self._pending_response(None)
        except EmailDeliveryError:
            return Response(
                {"detail": EMAIL_UNAVAILABLE_DETAIL},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return self._pending_response(verification_url)

    def _pending_response(self, verification_url):
        data = {"detail": REGISTRATION_PENDING_DETAIL}
        if verification_url and settings.EMAIL_DEBUG_LINKS:
            data["debugEmailVerificationUrl"] = verification_url
        return Response(data, status=status.HTTP_201_CREATED)


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = (AtomicScopedRateThrottle, LoginEmailRateThrottle)
    throttle_scope = "login"


class EmailVerifiedTokenRefreshView(TokenRefreshView):
    # A session that outlives its access token still has to reach the screen (L26-OPER-08).
    legal_acceptance_exempt = True

    serializer_class = EmailVerifiedTokenRefreshSerializer
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "token_refresh"


@extend_schema(request=LogoutSerializer, responses={204: None})
class LogoutView(APIView):
    # Leaving is always allowed, whatever is owed (L26-OPER-08).
    legal_acceptance_exempt = True

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            token = RefreshToken(serializer.validated_data["refresh"])
            token.blacklist()
        except TokenError:
            return Response(
                {"detail": "Nieprawidłowy albo wygasły refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)
