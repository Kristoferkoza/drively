from django.conf import settings
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import EMAIL_UNAVAILABLE_DETAIL, send_password_reset_message
from apps.users.serializers.api_responses import DetailResponseSerializer
from apps.users.serializers.auth import (
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
)
from apps.users.services.email_delivery import EmailDeliveryError
from apps.users.services.sessions import revoke_user_refresh_tokens
from apps.users.throttling import (
    PasswordResetConfirmUidRateThrottle,
    PasswordResetEmailRateThrottle,
)


@extend_schema(
    request=PasswordResetRequestSerializer,
    responses={200: DetailResponseSerializer, 503: DetailResponseSerializer},
)
class PasswordResetRequestView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle, PasswordResetEmailRateThrottle)
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        reset_url = None
        user = serializer.get_user()
        if user:
            try:
                reset_url = send_password_reset_message(user)
            except EmailDeliveryError:
                # The neutral 200 below is what keeps this endpoint from
                # confirming which addresses have accounts, and answering 503
                # here gives that away for the duration of an outage. It still
                # wins: while the channel is down nobody can reset a password
                # anyway, and the alternative is telling every user we sent a
                # link we did not send.
                return Response(
                    {"detail": EMAIL_UNAVAILABLE_DETAIL},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        data = {
            "detail": (
                "Jeśli konto z podanym adresem e-mail istnieje, wysłaliśmy link "
                "do zresetowania hasła."
            )
        }
        if settings.EMAIL_DEBUG_LINKS and reset_url:
            data["debugResetUrl"] = reset_url

        return Response(data, status=status.HTTP_200_OK)


@extend_schema(request=PasswordResetConfirmSerializer, responses={204: None})
class PasswordResetConfirmView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle, PasswordResetConfirmUidRateThrottle)
    throttle_scope = "password_reset_confirm"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=PasswordChangeSerializer, responses={204: None})
class PasswordChangeView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data["newPassword"])
        request.user.last_password_change_at = timezone.now()
        request.user.save(update_fields=["password", "last_password_change_at"])
        # Whoever else held a session loses it here. Without this the refresh
        # token issued before the change keeps working and the remediation
        # changes nothing for them.
        revoke_user_refresh_tokens(request.user)

        return Response(status=status.HTTP_204_NO_CONTENT)
