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
from apps.users.names import name_validator
from apps.users.phone import PHONE_MAX_LENGTH, phone_validator
from apps.users.services.sessions import revoke_user_refresh_tokens

from .common import User, record_login_event
from .legal import AccountConsentValidationMixin
from .profile import UserSerializer


class RegisterSerializer(AccountConsentValidationMixin, serializers.ModelSerializer):
    # Declared explicitly to drop the automatic UniqueValidator, a distinct 400
    # for a taken address being an enumeration vector: the database constraint
    # is still the floor.
    email = serializers.EmailField(max_length=254)
    firstName = serializers.CharField(
        source="first_name", max_length=150, validators=[name_validator]
    )
    lastName = serializers.CharField(
        source="last_name", max_length=150, validators=[name_validator]
    )
    birthDate = serializers.DateField(source="birth_date")
    phone = serializers.CharField(max_length=PHONE_MAX_LENGTH, validators=[phone_validator])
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
        # Uniqueness is not enforced here, a distinct field error letting anyone
        # probe who is registered: a taken address gets the same 201 as a new
        # one, and the database constraint is the floor against a real duplicate.
        return User.objects.normalize_email(value)

    def validate_password(self, value: str) -> str:
        validate_password(value)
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
        # exists to remove.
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
                {"email": "Podaj adres e-mail, aby wysłać link potwierdzający."},
                code="email_required",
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
                    "email": self.user.email,
                },
                code="email_not_verified",
            )

        data["user"] = UserSerializer(self.user).data

        # The pair is reissued rather than patched, the parent having already
        # stringified its tokens and the claim having to be inside the signature.
        # The refresh carries it, so it survives without a second lookup.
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
                "Nie znaleziono aktywnego konta dla tego logowania.",
                code="user_not_found",
            ) from None

        if not user.email_verified_at:
            raise AuthenticationFailed(
                "Potwierdź adres e-mail przed zalogowaniem.",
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
            raise serializers.ValidationError(
                "Obecne hasło jest nieprawidłowe.", code="current_password_invalid"
            )
        return value

    def validate(self, attrs):
        if attrs["newPassword"] != attrs["confirmPassword"]:
            raise serializers.ValidationError(
                {"confirmPassword": "Nowe hasła nie są identyczne."}, code="password_mismatch"
            )

        validate_password(attrs["newPassword"], self.context["request"].user)
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def get_user(self):
        email = self.validated_data["email"].lower()
        return User.objects.filter(email__iexact=email, is_active=True).order_by("id").first()


def _user_from_token_link(attrs, invalid_message: str):
    """The active user an emailed ``uid`` and ``token`` pair points to, or one refusal for any fault."""
    try:
        user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
        user = User.objects.get(pk=user_id, is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None
    if user is None or not default_token_generator.check_token(user, attrs["token"]):
        raise serializers.ValidationError({"token": invalid_message}, code="invalid_token")
    return user


def _refuse_an_account_in_use(user):
    # The condition the panel uses to offer an invitation, checked again because
    # the token does not carry it: one generator issues every token, so a
    # plain reset link would otherwise verify an address on this endpoint.
    if user.account_in_use:
        raise serializers.ValidationError(
            {"token": "Ten link nie służy do ustawienia hasła na tym koncie."},
            code="token_account_mismatch",
        )


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)

    # User-facing copy, not a secret.
    invalid_token_message = "Link resetowania hasła jest nieprawidłowy albo wygasł."  # noqa: S105

    def validate(self, attrs):
        if attrs["newPassword"] != attrs["confirmPassword"]:
            raise serializers.ValidationError(
                {"confirmPassword": "Nowe hasła nie są identyczne."}, code="password_mismatch"
            )

        user = _user_from_token_link(attrs, self.invalid_token_message)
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

    A password reset alone leaves the learner where they were, sign-in refusing on the unverified address, and this inherits the reset's token check because the token, the expiry and the password rules are one question.
    """

    # The learner followed an invitation, not a reset they asked for.
    invalid_token_message = "Link zaproszenia jest nieprawidłowy albo wygasł. Poproś szkołę o nowe zaproszenie."  # noqa: S105

    def validate(self, attrs):
        attrs = super().validate(attrs)
        _refuse_an_account_in_use(attrs["user"])
        return attrs

    def save(self, **kwargs):
        user = super().save(**kwargs)
        if not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=["email_verified_at"])
        return user


# Checking a link reads the token and spends nothing: only a new password retires it.
class PasswordResetLinkCheckSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)

    invalid_token_message = PasswordResetConfirmSerializer.invalid_token_message

    def validate(self, attrs):
        _user_from_token_link(attrs, self.invalid_token_message)
        return attrs


class SchoolInvitationLinkCheckSerializer(PasswordResetLinkCheckSerializer):
    invalid_token_message = SchoolInvitationAcceptSerializer.invalid_token_message

    def validate(self, attrs):
        _refuse_an_account_in_use(_user_from_token_link(attrs, self.invalid_token_message))
        return attrs


class EmailVerificationConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)

    def validate(self, attrs):
        attrs["user"] = _user_from_token_link(
            attrs, "Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł."
        )
        return attrs

    def save(self, **kwargs):
        user = self.validated_data["user"]
        if not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=["email_verified_at"])
        return user


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
