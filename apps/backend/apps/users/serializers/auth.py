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

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from apps.users.services.sessions import revoke_user_refresh_tokens

from .birth_date import validate_birth_date
from .common import User, record_login_event
from .profile import UserSerializer


class RegisterSerializer(serializers.ModelSerializer):
    # Declared explicitly to drop the ModelSerializer's automatic UniqueValidator
    # on the unique email column: a taken address must not raise a distinct 400
    # here (that is an enumeration vector). Uniqueness stays enforced by the DB
    # constraint and handled enumeration-safely in RegisterView.
    email = serializers.EmailField()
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
        # Uniqueness is deliberately NOT enforced here. Revealing that an address
        # already has an account (a distinct 400 field error) lets anyone probe
        # who is registered. The view keeps registration enumeration-safe: a
        # taken address gets the same 201 "check your email" as a new one. The DB
        # unique constraint is still the hard floor against a real duplicate.
        return User.objects.normalize_email(value).lower()

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def validate_birthDate(self, value):
        return validate_birth_date(value)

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
        # The version is recorded next to the timestamp, always together: a
        # registration that stored one without the other is the state this row
        # exists to remove (L26-OPER-03).
        validated_data["terms_accepted_version"] = CURRENT_TERMS_VERSION
        validated_data["privacy_accepted_version"] = CURRENT_PRIVACY_VERSION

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
            User.objects.filter(email__iexact=email.lower(), is_active=True).order_by("id").first()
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

        # The pair is reissued rather than patched: the parent already stringified
        # its tokens, and the claim has to be inside the signature. Recording the
        # login stays after the verification check, so a refused sign-in still
        # writes no history. The refresh token carries the claim and SimpleJWT
        # copies it into every access token minted from it, so it survives a
        # refresh without a second lookup.
        refresh = self.get_token(self.user)
        refresh["login_event"] = str(record_login_event(self.user, self.context["request"]).uuid)
        data["refresh"] = str(refresh)
        data["access"] = str(refresh.access_token)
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
            ) from None

        if not user.email_verified_at:
            raise AuthenticationFailed(
                {
                    "detail": "Potwierdź adres e-mail, aby odświeżyć sesję.",
                    "code": "email_not_verified",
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
            raise serializers.ValidationError({"confirmPassword": "Nowe hasła nie są identyczne."})

        validate_password(attrs["newPassword"], self.context["request"].user)
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def get_user(self):
        email = self.validated_data["email"].lower()
        return User.objects.filter(email__iexact=email, is_active=True).order_by("id").first()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs["newPassword"] != attrs["confirmPassword"]:
            raise serializers.ValidationError({"confirmPassword": "Nowe hasła nie są identyczne."})

        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError(
                {"token": "Link resetowania hasła jest nieprawidłowy albo wygasł."}
            ) from None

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
        # A reset is the stronger claim of the two: the person could not sign
        # in at all, so any session that still exists is not theirs.
        revoke_user_refresh_tokens(user)
        return user


class SchoolInvitationAcceptSerializer(PasswordResetConfirmSerializer):
    """Accepting a school's invitation: one link, both locks.

    PANEL-03. An account a school entered has no usable password and no
    verified address, and sign-in refuses on the second even after the first is
    fixed. A password reset alone therefore leaves the learner exactly where
    they were, which is what made this row necessary at all.

    Inherits the reset's token check rather than repeating it: the token, the
    expiry and the password rules are the same question and must not drift into
    two answers. The only difference is the line below, and it is honest to
    draw: the person is reading the link at the address it was sent to, which
    is the same proof the verification mail asks for.
    """

    def validate(self, attrs):
        attrs = super().validate(attrs)
        user = attrs["user"]
        # The same condition the panel uses to decide whether to offer an
        # invitation at all, repeated here because the token does not carry it.
        # Every token this project issues comes from one generator, so a plain
        # reset link would otherwise work on this endpoint and quietly verify an
        # address its owner had deliberately left unverified. The docstring
        # above claims the two are tellable apart; this is what makes that true.
        if user.email_verified_at or user.has_usable_password():
            raise serializers.ValidationError(
                {"token": "Ten link nie służy do ustawienia hasła na tym koncie."}
            )
        return attrs

    def save(self, **kwargs):
        user = super().save(**kwargs)
        if not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=["email_verified_at"])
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
            ) from None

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
