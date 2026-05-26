import ipaddress

from django.contrib.auth import get_user_model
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

from .models import (
    UserLoginEvent,
    UserNotification,
    UserNotificationDeliveryChannel,
    UserNotificationPreferences,
)

User = get_user_model()


def get_client_ip(request) -> str | None:
    """Return a validated client IP address from proxy-aware request headers."""

    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    candidate = forwarded_for.split(",", 1)[0].strip() or request.META.get(
        "REMOTE_ADDR",
        "",
    ).strip()
    if not candidate:
        return None

    try:
        ipaddress.ip_address(candidate)
    except ValueError:
        return None

    return candidate


def get_device_label(user_agent: str) -> str:
    """Build a compact user-facing device label from a browser user agent."""

    if not user_agent:
        return "Nieznane urządzenie"

    browser = "Przeglądarka"
    if "Edg/" in user_agent or "Edge/" in user_agent:
        browser = "Edge"
    elif "Chrome/" in user_agent and "Chromium" not in user_agent:
        browser = "Chrome"
    elif "Firefox/" in user_agent:
        browser = "Firefox"
    elif "Safari/" in user_agent:
        browser = "Safari"

    platform = "urządzeniu"
    if "Windows" in user_agent:
        platform = "Windows"
    elif "iPhone" in user_agent:
        platform = "iPhone"
    elif "iPad" in user_agent:
        platform = "iPad"
    elif "Android" in user_agent:
        platform = "Android"
    elif "Mac OS X" in user_agent or "Macintosh" in user_agent:
        platform = "macOS"
    elif "Linux" in user_agent:
        platform = "Linux"

    return f"{browser} na {platform}"


def get_location_label(ip_address: str | None) -> str:
    """Return a safe, simplified location label without external geolocation."""

    if not ip_address:
        return "Lokalizacja niedostępna"

    parsed = ipaddress.ip_address(ip_address)
    if parsed.is_private or parsed.is_loopback or parsed.is_link_local:
        return "Lokalizacja niedostępna"

    return f"Adres IP {ip_address}"


def record_login_event(user, request) -> None:
    """Persist a lightweight login history entry for a successful sign-in."""

    ip_address = get_client_ip(request)
    user_agent = request.META.get("HTTP_USER_AGENT", "")[:1000]
    UserLoginEvent.objects.create(
        user=user,
        ip_address=ip_address,
        user_agent=user_agent,
        device=get_device_label(user_agent),
        location=get_location_label(ip_address),
    )


class NotificationPreferencesSerializer(serializers.ModelSerializer):
    lessonReminders = serializers.BooleanField(source="lesson_reminders")
    examReminders = serializers.BooleanField(source="exam_reminders")
    progressUpdates = serializers.BooleanField(source="progress_updates")
    showLearningSection = serializers.BooleanField(source="show_learning_section")

    class Meta:
        model = UserNotificationPreferences
        fields = (
            "email",
            "push",
            "sms",
            "lessonReminders",
            "examReminders",
            "progressUpdates",
            "marketing",
            "showLearningSection",
        )




class UserNotificationSerializer(serializers.ModelSerializer):
    """Serialize one platform inbox notification for the authenticated user."""

    read = serializers.BooleanField(read_only=True)
    schoolName = serializers.CharField(source="school_name", allow_blank=True)
    actionUrl = serializers.CharField(source="action_url", allow_blank=True)
    actionLabel = serializers.CharField(source="action_label", allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at")
    deliveredChannels = serializers.SerializerMethodField()

    class Meta:
        model = UserNotification
        fields = (
            "uuid",
            "type",
            "title",
            "message",
            "status",
            "priority",
            "read",
            "schoolName",
            "actionUrl",
            "actionLabel",
            "createdAt",
            "deliveredChannels",
        )

    def get_deliveredChannels(self, obj) -> list[str]:
        channels = [
            delivery.channel
            for delivery in obj.deliveries.all()
            if delivery.channel
        ]
        if UserNotificationDeliveryChannel.PLATFORM not in channels:
            channels.append(UserNotificationDeliveryChannel.PLATFORM)
        return channels


class UserNotificationListResponseSerializer(serializers.Serializer):
    """Response shape for the user's notification inbox."""

    items = UserNotificationSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    unreadCount = serializers.IntegerField(min_value=0)
    channels = serializers.ListField(child=serializers.CharField())


class UserSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(read_only=True)
    firstName = serializers.CharField(
        source="first_name", required=False, allow_blank=True
    )
    lastName = serializers.CharField(
        source="last_name", required=False, allow_blank=True
    )
    birthDate = serializers.DateField(
        source="birth_date", required=False, allow_null=True
    )
    avatarUrl = serializers.URLField(
        source="avatar_url", required=False, allow_blank=True
    )
    dataConfirmedAt = serializers.DateTimeField(
        source="data_confirmed_at", read_only=True
    )
    termsAcceptedAt = serializers.DateTimeField(
        source="terms_accepted_at", read_only=True
    )
    privacyAcceptedAt = serializers.DateTimeField(
        source="privacy_accepted_at", read_only=True
    )
    emailVerifiedAt = serializers.DateTimeField(
        source="email_verified_at", read_only=True
    )

    class Meta:
        model = User
        fields = (
            "id",
            "uuid",
            "email",
            "firstName",
            "lastName",
            "birthDate",
            "phone",
            "avatarUrl",
            "dataConfirmedAt",
            "termsAcceptedAt",
            "privacyAcceptedAt",
            "emailVerifiedAt",
            "date_joined",
        )
        read_only_fields = (
            "id",
            "uuid",
            "email",
            "dataConfirmedAt",
            "termsAcceptedAt",
            "privacyAcceptedAt",
            "emailVerifiedAt",
            "date_joined",
        )

    def validate_birthDate(self, value):
        if value and value > timezone.localdate():
            raise serializers.ValidationError(
                "Data urodzenia nie może być z przyszłości."
            )
        return value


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


class UserLoginEventSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="logged_at")
    current = serializers.SerializerMethodField()

    class Meta:
        model = UserLoginEvent
        fields = (
            "id",
            "device",
            "location",
            "date",
            "current",
        )

    def get_current(self, event):
        return event.pk == self.context.get("current_login_event_id")


class AccountOverviewSerializer(serializers.Serializer):
    createdAt = serializers.DateTimeField(source="date_joined")
    lastLoginAt = serializers.DateTimeField(source="last_login", allow_null=True)
    status = serializers.SerializerMethodField()
    verificationStatus = serializers.SerializerMethodField()
    emailVerifiedAt = serializers.DateTimeField(
        source="email_verified_at",
        allow_null=True,
    )
    twoFactorEnabled = serializers.SerializerMethodField()
    lastPasswordChangeAt = serializers.DateTimeField(
        source="last_password_change_at",
        allow_null=True,
    )

    def get_status(self, user):
        return "ACTIVE" if user.is_active else "INACTIVE"

    def get_verificationStatus(self, user):
        return "VERIFIED" if user.email_verified_at else "UNVERIFIED"

    def get_twoFactorEnabled(self, user):
        # Two-factor authentication is a separate future feature.
        return False


class AccountDeactivationSerializer(serializers.Serializer):
    confirmation = serializers.CharField(trim_whitespace=True)
    refresh = serializers.CharField(required=False, allow_blank=True)

    def validate_confirmation(self, value: str) -> str:
        if value != "USUŃ KONTO":
            raise serializers.ValidationError("Wpisz 'USUŃ KONTO' aby potwierdzić.")
        return value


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
