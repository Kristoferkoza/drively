from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.utils import timezone
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.settings import api_settings

from .common import User, record_login_event
from .profile import UserSerializer


class RegisterSerializer(serializers.ModelSerializer):
    firstName = serializers.CharField(source="first_name")
    lastName = serializers.CharField(source="last_name")
    birthDate = serializers.DateField(source="birth_date")
    phone = serializers.RegexField(
        regex=r"^\+?[0-9\s-]{7,}$",
        max_length=32,
        error_messages={"invalid": "Podaj poprawny numer telefonu."},
    )
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmData = serializers.BooleanField(write_only=True)
    acceptTerms = serializers.BooleanField(write_only=True)
    acceptPrivacy = serializers.BooleanField(write_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "password",
            "firstName",
            "lastName",
            "birthDate",
            "phone",
            "confirmData",
            "acceptTerms",
            "acceptPrivacy",
        )
        read_only_fields = ("id",)

    def validate_email(self, value: str) -> str:
        normalized = User.objects.normalize_email(value).lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError(
                "Użytkownik z tym adresem e-mail już istnieje."
            )
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def validate_birthDate(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError(
                "Data urodzenia nie może być z przyszłości."
            )
        return value

    def validate_confirmData(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError("Musisz potwierdzić poprawność danych.")
        return value

    def validate_acceptTerms(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError("Musisz zaakceptować regulamin.")
        return value

    def validate_acceptPrivacy(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError("Musisz zaakceptować politykę prywatności.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        validated_data.pop("confirmData")
        validated_data.pop("acceptTerms")
        validated_data.pop("acceptPrivacy")

        now = timezone.now()
        validated_data["data_confirmed_at"] = now
        validated_data["terms_accepted_at"] = now
        validated_data["privacy_accepted_at"] = now

        return User.objects.create_user(password=password, **validated_data)


class EmailVerificationRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False)

    def validate(self, attrs):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return attrs

        if not attrs.get("email"):
            raise serializers.ValidationError(
                {"email": "Podaj adres e-mail, aby wysłać link weryfikacyjny."}
            )

        return attrs

    def get_user(self):
        email = self.validated_data.get("email")
        if not email:
            return None

        return (
            User.objects.filter(email__iexact=email.lower(), is_active=True)
            .order_by("id")
            .first()
        )


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    """JWT serializer that returns basic user data next to tokens."""

    default_error_messages = {
        "no_active_account": "Nie znaleziono aktywnego konta z podanymi danymi logowania."
    }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        if not self.user.email_verified_at:
            raise AuthenticationFailed(
                {
                    "detail": "Potwierdź adres e-mail przed zalogowaniem.",
                    "code": "email_not_verified",
                    "email": self.user.email,
                },
                code="email_not_verified",
            )

        data["user"] = UserSerializer(self.user).data
        record_login_event(self.user, self.context["request"])
        return data


class EmailVerifiedTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = self.token_class(attrs["refresh"])
        user_id = refresh.get(api_settings.USER_ID_CLAIM)

        try:
            user = User.objects.get(
                **{api_settings.USER_ID_FIELD: user_id},
                is_active=True,
            )
        except User.DoesNotExist:
            raise AuthenticationFailed(
                "Nie znaleziono aktywnego konta dla tego tokenu.",
                code="user_not_found",
            )

        if not user.email_verified_at:
            raise AuthenticationFailed(
                {
                    "detail": "Potwierdź adres e-mail, aby odświeżyć sesję.",
                    "code": "email_not_verified",
                    "email": user.email,
                },
                code="email_not_verified",
            )

        return super().validate(attrs)


class PasswordChangeSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_currentPassword(self, value: str) -> str:
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Obecne hasło jest nieprawidłowe.")
        return value

    def validate(self, attrs):
        if attrs["newPassword"] != attrs["confirmPassword"]:
            raise serializers.ValidationError(
                {"confirmPassword": "Nowe hasła nie są identyczne."}
            )

        validate_password(attrs["newPassword"], self.context["request"].user)
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def get_user(self):
        email = self.validated_data["email"].lower()
        return (
            User.objects.filter(email__iexact=email, is_active=True)
            .order_by("id")
            .first()
        )


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs["newPassword"] != attrs["confirmPassword"]:
            raise serializers.ValidationError(
                {"confirmPassword": "Nowe hasła nie są identyczne."}
            )

        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError(
                {"token": "Link resetowania hasła jest nieprawidłowy albo wygasł."}
            )

        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                {"token": "Link resetowania hasła jest nieprawidłowy albo wygasł."}
            )

        validate_password(attrs["newPassword"], user)
        attrs["user"] = user
        return attrs

    def save(self, **kwargs):
        user = self.validated_data["user"]
        user.set_password(self.validated_data["newPassword"])
        user.last_password_change_at = timezone.now()
        user.save(update_fields=["password", "last_password_change_at"])
        return user


class EmailVerificationConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)

    def validate(self, attrs):
        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError(
                {"token": "Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł."}
            )

        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                {"token": "Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł."}
            )

        attrs["user"] = user
        return attrs

    def save(self, **kwargs):
        user = self.validated_data["user"]
        if not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=["email_verified_at"])
        return user


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
