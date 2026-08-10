from django.conf import settings
from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import EMAIL_UNAVAILABLE_DETAIL, send_email_verification_message
from apps.users.serializers.auth import (
    EmailTokenObtainPairSerializer,
    EmailVerifiedTokenRefreshSerializer,
    LogoutSerializer,
    RegisterSerializer,
)
from apps.users.serializers.profile import UserSerializer
from apps.users.services.email_delivery import EmailDeliveryError
from apps.users.throttling import LoginEmailRateThrottle


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            # The account and the message that unlocks it stand or fall
            # together. Keeping an account whose owner never got the link, on
            # an address that can no longer be registered, is a worse state
            # than no account at all.
            with transaction.atomic():
                user = serializer.save()
                verification_url = send_email_verification_message(user)
        except EmailDeliveryError:
            return Response(
                {"detail": EMAIL_UNAVAILABLE_DETAIL},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        data = UserSerializer(user).data
        if settings.EMAIL_DEBUG_LINKS:
            data["debugEmailVerificationUrl"] = verification_url
        return Response(data, status=status.HTTP_201_CREATED)


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = (AtomicScopedRateThrottle, LoginEmailRateThrottle)
    throttle_scope = "login"


class EmailVerifiedTokenRefreshView(TokenRefreshView):
    serializer_class = EmailVerifiedTokenRefreshSerializer
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "token_refresh"


@extend_schema(request=LogoutSerializer, responses={204: None})
class LogoutView(APIView):
    permission_classes = (IsAuthenticated,)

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
