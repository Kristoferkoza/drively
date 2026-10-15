from django.conf import settings
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import describe_link_lifetime, send_password_reset_message
from apps.users.exceptions import EmailUnavailable
from apps.users.serializers.api_responses import DetailResponseSerializer
from apps.users.serializers.auth import (
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetLinkCheckSerializer,
    PasswordResetRequestSerializer,
    SchoolInvitationAcceptSerializer,
    SchoolInvitationLinkCheckSerializer,
)
from apps.users.services.email_adapters import EmailDeliveryError, EmailSuppressedError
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
            except EmailSuppressedError:
                # Suppression is a stable fact about this address rather than an
                # outage, so a 503 only when an account exists would turn the
                # list into an existence oracle: no link either way.
                pass
            except EmailDeliveryError:
                # A 503 gives away which addresses have accounts for as long as
                # the outage lasts, and it still wins: nobody can reset anything
                # meanwhile, and the alternative promises a link nobody sent.
                raise EmailUnavailable from None

        data = {
            "detail": (
                "Jeśli konto z podanym adresem e-mail istnieje, wysłaliśmy link "
                "do zresetowania hasła."
            ),
            "linkLifetime": describe_link_lifetime(),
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


@extend_schema(request=PasswordResetLinkCheckSerializer, responses={204: None})
class PasswordResetLinkCheckView(APIView):
    """Whether an emailed link still works, asked when its page opens; a POST keeps the token out of logs."""

    permission_classes = (AllowAny,)
    # The confirm's buckets, per address and per account, so checking first adds no guesses.
    throttle_classes = (AtomicScopedRateThrottle, PasswordResetConfirmUidRateThrottle)
    throttle_scope = "password_reset_confirm"
    check_serializer = PasswordResetLinkCheckSerializer

    def post(self, request):
        self.check_serializer(data=request.data).is_valid(raise_exception=True)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=PasswordChangeSerializer, responses={204: None})
class PasswordChangeView(APIView):
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "current_password_check"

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


@extend_schema(request=SchoolInvitationAcceptSerializer, responses={204: None})
class SchoolInvitationAcceptView(APIView):
    """One link that sets a password and verifies the address.

    Separate from the reset above, which says nothing about who owns an address and must not start to.
    """

    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle, PasswordResetConfirmUidRateThrottle)
    throttle_scope = "password_reset_confirm"

    def post(self, request):
        serializer = SchoolInvitationAcceptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=SchoolInvitationLinkCheckSerializer, responses={204: None})
class SchoolInvitationLinkCheckView(PasswordResetLinkCheckView):
    check_serializer = SchoolInvitationLinkCheckSerializer
