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
    REGISTRATION_PENDING_DETAIL,
    describe_link_lifetime,
    send_email_verification_message,
    send_existing_account_notice,
)
from apps.users.exceptions import EmailUnavailable, InvalidRefreshToken
from apps.users.selectors.accounts import get_user_by_email
from apps.users.serializers.api_responses import DetailResponseSerializer
from apps.users.serializers.auth import (
    EmailTokenObtainPairSerializer,
    EmailVerificationConfirmSerializer,
    EmailVerificationRequestSerializer,
    EmailVerifiedTokenRefreshSerializer,
    LogoutSerializer,
    RegisterSerializer,
)
from apps.users.services.email_adapters import EmailDeliveryError, EmailSuppressedError
from apps.users.throttling import (
    EmailVerificationConfirmUidRateThrottle,
    EmailVerificationEmailRateThrottle,
    LoginEmailRateThrottle,
    RegisterEmailRateThrottle,
)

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
        # Counted after validation: empty forms naming an address would lock its owner out unseen.
        mail_budget = RegisterEmailRateThrottle()
        if not mail_budget.allow_request(request, self):
            self.throttled(request, mail_budget.wait())
        email = serializer.validated_data["email"]

        try:
            existing = get_user_by_email(email)
            if existing is not None:
                # Enumeration-safe: an address that already has an account gets
                # the same 201 as a new one, and the real owner is nudged to log
                # in, so the endpoint never confirms who is registered here.
                send_existing_account_notice(existing)
                return self._pending_response(None)

            # The account and the message that unlocks it stand or fall together:
            # an account whose owner never got the link, on an address nobody can
            # register again, is worse than no account.
            with transaction.atomic():
                user = serializer.save()
                verification_url = send_email_verification_message(user)
        except IntegrityError:
            # A concurrent registration won the race between the existence check
            # and save(); stay indistinguishable rather than leaking a 500.
            return self._pending_response(None)
        except EmailDeliveryError:
            raise EmailUnavailable from None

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
    # A session that outlives its access token still has to reach the screen.
    legal_acceptance_exempt = True

    serializer_class = EmailVerifiedTokenRefreshSerializer
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "token_refresh"


@extend_schema(request=LogoutSerializer, responses={204: None})
class LogoutView(APIView):
    # Leaving is always allowed, whatever is owed.
    legal_acceptance_exempt = True

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            token = RefreshToken(serializer.validated_data["refresh"])
            token.blacklist()
        except TokenError:
            raise InvalidRefreshToken from None

        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    request=EmailVerificationRequestSerializer,
    responses={200: DetailResponseSerializer, 503: DetailResponseSerializer},
)
class EmailVerificationRequestView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle, EmailVerificationEmailRateThrottle)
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
    # One token generator signs every account link, so this check also needs a per-account budget.
    throttle_classes = (AtomicScopedRateThrottle, EmailVerificationConfirmUidRateThrottle)
    throttle_scope = "email_verify_confirm"

    def post(self, request):
        serializer = EmailVerificationConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
