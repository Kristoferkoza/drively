from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import APIException
from rest_framework_simplejwt.tokens import RefreshToken

from apps.common.brand import BRAND_NAME
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from apps.users.models import SocialAccount, SocialAuthTokenKind
from apps.users.services.social_auth import (
    SocialOAuthError,
    consume_social_auth_token,
    get_valid_social_auth_token,
)

from .birth_date import validate_birth_date
from .common import User, record_login_event
from .profile import UserSerializer


class SocialAuthSessionFailed(APIException):
    status_code = 401
    default_detail = "Sesja logowania wygasła albo jest nieprawidłowa."
    default_code = "social_auth_invalid"


def build_social_auth_response(user, request) -> dict:
    refresh = RefreshToken.for_user(user)
    # The token names the login it was issued for.
    refresh["login_event"] = str(record_login_event(user, request).uuid)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
        "user": UserSerializer(user).data,
    }


class SocialAuthTokenInputSerializer(serializers.Serializer):
    token = serializers.CharField(write_only=True, trim_whitespace=True)


class SocialAuthSessionSerializer(SocialAuthTokenInputSerializer):
    def validate(self, attrs):
        try:
            token = get_valid_social_auth_token(
                raw_token=attrs["token"],
                kind=SocialAuthTokenKind.LOGIN,
            )
        except SocialOAuthError as exc:
            raise SocialAuthSessionFailed(str(exc), code="social_auth_invalid") from exc

        if not token.user or not token.user.is_active:
            raise SocialAuthSessionFailed(
                "Nie znaleziono aktywnego konta dla tej sesji logowania.",
                code="user_not_found",
            )

        if not token.user.email_verified_at:
            raise SocialAuthSessionFailed(
                {
                    "detail": "Potwierdź adres e-mail przed zalogowaniem.",
                    "email": token.user.email,
                },
                code="email_not_verified",
            )

        attrs["social_auth_token"] = token
        return attrs

    @transaction.atomic
    def save(self, **kwargs):
        try:
            token = consume_social_auth_token(
                raw_token=self.validated_data["token"],
                kind=SocialAuthTokenKind.LOGIN,
            )
        except SocialOAuthError as exc:
            raise SocialAuthSessionFailed(str(exc), code="social_auth_invalid") from exc
        SocialAccount.objects.filter(
            provider=token.provider,
            provider_user_id=token.provider_user_id,
        ).update(last_login_at=timezone.now())
        return build_social_auth_response(token.user, self.context["request"])


class SocialAuthOnboardingPreviewSerializer(SocialAuthTokenInputSerializer):
    def validate(self, attrs):
        try:
            attrs["social_auth_token"] = get_valid_social_auth_token(
                raw_token=attrs["token"],
                kind=SocialAuthTokenKind.ONBOARDING,
            )
        except SocialOAuthError as exc:
            raise serializers.ValidationError(
                {"token": str(exc)}, code="invalid_social_token"
            ) from exc
        return attrs

    def to_representation(self, instance):
        token = self.validated_data["social_auth_token"]
        locked_fields = ["email"]
        if token.first_name:
            locked_fields.append("firstName")
        if token.last_name:
            locked_fields.append("lastName")

        return {
            "provider": token.provider,
            "email": token.email,
            "firstName": token.first_name,
            "lastName": token.last_name,
            "avatarUrl": token.avatar_url,
            "lockedFields": locked_fields,
        }


class SocialAuthOnboardingCompleteSerializer(SocialAuthTokenInputSerializer):
    firstName = serializers.CharField(source="first_name", required=False, allow_blank=True)
    lastName = serializers.CharField(source="last_name", required=False, allow_blank=True)
    birthDate = serializers.DateField(source="birth_date")
    phone = serializers.RegexField(
        regex=r"^\+?[0-9\s-]{7,}$",
        max_length=32,
        error_messages={"invalid": "Podaj poprawny numer telefonu."},
    )
    confirmData = serializers.BooleanField(write_only=True)
    acceptTerms = serializers.BooleanField(write_only=True)
    acceptPrivacy = serializers.BooleanField(write_only=True)

    def validate_birthDate(self, value):
        return validate_birth_date(value)

    def validate_confirmData(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz potwierdzić poprawność danych.", code="data_confirmation_required"
            )
        return value

    def validate_acceptTerms(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz zaakceptować regulamin.", code="terms_acceptance_required"
            )
        return value

    def validate_acceptPrivacy(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz zaakceptować politykę prywatności.", code="privacy_acceptance_required"
            )
        return value

    def validate(self, attrs):
        try:
            token = get_valid_social_auth_token(
                raw_token=attrs["token"],
                kind=SocialAuthTokenKind.ONBOARDING,
            )
        except SocialOAuthError as exc:
            raise serializers.ValidationError(
                {"token": str(exc)}, code="invalid_social_token"
            ) from exc

        first_name = token.first_name or attrs.get("first_name", "")
        last_name = token.last_name or attrs.get("last_name", "")
        if not first_name.strip():
            raise serializers.ValidationError(
                {"firstName": "Podaj imię."}, code="first_name_required"
            )
        if not last_name.strip():
            raise serializers.ValidationError(
                {"lastName": "Podaj nazwisko."}, code="last_name_required"
            )

        if User.objects.filter(email__iexact=token.email).exists():
            raise serializers.ValidationError(
                {"email": "Konto z tym adresem e-mail już istnieje. Zaloguj się hasłem."},
                code="email_taken",
            )
        if SocialAccount.objects.filter(
            provider=token.provider,
            provider_user_id=token.provider_user_id,
        ).exists():
            raise serializers.ValidationError(
                {"token": f"To konto społecznościowe jest już połączone z {BRAND_NAME}."},
                code="social_account_already_linked",
            )

        attrs["social_auth_token"] = token
        attrs["first_name"] = first_name.strip()
        attrs["last_name"] = last_name.strip()
        return attrs

    @transaction.atomic
    def save(self, **kwargs):
        try:
            token = consume_social_auth_token(
                raw_token=self.validated_data["token"],
                kind=SocialAuthTokenKind.ONBOARDING,
            )
        except SocialOAuthError as exc:
            raise serializers.ValidationError(
                {"token": str(exc)}, code="invalid_social_token"
            ) from exc

        now = timezone.now()
        try:
            user = User.objects.create_user(
                email=token.email,
                password=None,
                first_name=self.validated_data["first_name"],
                last_name=self.validated_data["last_name"],
                birth_date=self.validated_data["birth_date"],
                phone=self.validated_data["phone"],
                avatar_url=token.avatar_url,
                data_confirmed_at=now,
                terms_accepted_at=now,
                privacy_accepted_at=now,
                terms_accepted_version=CURRENT_TERMS_VERSION,
                privacy_accepted_version=CURRENT_PRIVACY_VERSION,
                email_verified_at=now,
            )
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {"email": "Konto z tym adresem e-mail już istnieje. Zaloguj się hasłem."},
                code="email_taken",
            ) from exc

        SocialAccount.objects.create(
            user=user,
            provider=token.provider,
            provider_user_id=token.provider_user_id,
            email=token.email,
            display_name=" ".join(
                part
                for part in (self.validated_data["first_name"], self.validated_data["last_name"])
                if part
            ),
            avatar_url=token.avatar_url,
            last_login_at=now,
        )
        return build_social_auth_response(user, self.context["request"])
