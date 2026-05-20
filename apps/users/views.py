from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import UserNotificationPreferences

from .serializers import (
    AccountDeactivationSerializer,
    AccountOverviewSerializer,
    EmailTokenObtainPairSerializer,
    EmailVerificationRequestSerializer,
    EmailVerifiedTokenRefreshSerializer,
    LogoutSerializer,
    NotificationPreferencesSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    EmailVerificationConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
)


def build_email_verification_url(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_APP_URL}/potwierdz-email/{uid}/{token}"


def send_email_verification_message(user):
    verification_url = build_email_verification_url(user)
    send_mail(
        subject="Potwierdź adres e-mail w Drively",
        message=(
            "Dziękujemy za rejestrację w Drively.\n\n"
            f"Aby potwierdzić adres e-mail, otwórz link: {verification_url}\n\n"
            "Dopóki nie potwierdzisz adresu e-mail, logowanie do aplikacji "
            "będzie zablokowane.\n\n"
            "Jeśli to nie Ty zakładałeś konto, zignoruj tę wiadomość."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return verification_url


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        verification_url = send_email_verification_message(user)
        data = UserSerializer(user).data
        if settings.EMAIL_DEBUG_LINKS:
            data["debugEmailVerificationUrl"] = verification_url
        return Response(data, status=status.HTTP_201_CREATED)


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"


class EmailVerifiedTokenRefreshView(TokenRefreshView):
    serializer_class = EmailVerifiedTokenRefreshSerializer
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user


class AccountOverviewView(generics.RetrieveAPIView):
    serializer_class = AccountOverviewSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def delete(self, request):
        serializer = AccountDeactivationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        refresh = serializer.validated_data.get("refresh")
        if refresh:
            try:
                token = RefreshToken(refresh)
                token.blacklist()
            except TokenError:
                return Response(
                    {"detail": "Nieprawidłowy albo wygasły refresh token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        request.user.is_active = False
        request.user.save(update_fields=["is_active"])

        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationPreferencesView(generics.RetrieveUpdateAPIView):
    serializer_class = NotificationPreferencesSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        preferences, _ = UserNotificationPreferences.objects.get_or_create(
            user=self.request.user,
        )
        return preferences


class EmailVerificationRequestView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"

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

        verification_url = send_email_verification_message(user)
        if settings.EMAIL_DEBUG_LINKS:
            data["debugEmailVerificationUrl"] = verification_url
        return Response(data, status=status.HTTP_200_OK)

class EmailVerificationConfirmView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = EmailVerificationConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetRequestView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        reset_url = None
        user = serializer.get_user()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = f"{settings.FRONTEND_APP_URL}/reset-hasla/{uid}/{token}"
            send_mail(
                subject="Reset hasła w Drively",
                message=(
                    "Otrzymaliśmy prośbę o reset hasła w Drively.\n\n"
                    f"Aby ustawić nowe hasło, otwórz link: {reset_url}\n\n"
                    "Jeśli to nie Ty wysłałeś tę prośbę, zignoruj tę wiadomość."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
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


class PasswordResetConfirmView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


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

        return Response(status=status.HTTP_204_NO_CONTENT)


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
