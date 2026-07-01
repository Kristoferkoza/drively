from django.utils import timezone
from rest_framework import serializers

from apps.common.throttling import get_throttle_status
from apps.users.models import UserLoginEvent

from .common import User


class UserSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(read_only=True)
    firstName = serializers.CharField(source="first_name", required=False, allow_blank=True)
    lastName = serializers.CharField(source="last_name", required=False, allow_blank=True)
    birthDate = serializers.DateField(source="birth_date", required=False, allow_null=True)
    avatarUrl = serializers.URLField(source="avatar_url", read_only=True, allow_blank=True)
    dataConfirmedAt = serializers.DateTimeField(source="data_confirmed_at", read_only=True)
    termsAcceptedAt = serializers.DateTimeField(source="terms_accepted_at", read_only=True)
    privacyAcceptedAt = serializers.DateTimeField(source="privacy_accepted_at", read_only=True)
    emailVerifiedAt = serializers.DateTimeField(source="email_verified_at", read_only=True)
    mediaLimits = serializers.SerializerMethodField()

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
            "mediaLimits",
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
            "mediaLimits",
            "date_joined",
        )

    def get_mediaLimits(self, user):
        return {
            "avatar": get_throttle_status("profile_avatar_upload", user.pk),
        }

    def validate_birthDate(self, value):
        if value and value > timezone.localdate():
            raise serializers.ValidationError("Data urodzenia nie może być z przyszłości.")
        return value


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
    currentPassword = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        trim_whitespace=False,
    )
    refresh = serializers.CharField(required=False, allow_blank=True)

    def validate_confirmation(self, value: str) -> str:
        if value != "USUŃ KONTO":
            raise serializers.ValidationError("Wpisz 'USUŃ KONTO' aby potwierdzić.")
        return value

    def validate(self, attrs):
        # Dezaktywacja konta jest nieodwracalna z poziomu API, wiec konta z
        # ustawionym haslem musza je potwierdzic ponownie - nie wystarczy sama
        # sesja (skradziony/pozostawiony token nie powinien wystarczyc do
        # trwalej dezaktywacji). Konta zalozone przez logowanie spoleczne (bez
        # uzywalnego hasla) sa zwolnione - nie maja hasla do weryfikacji.
        user = self.context["request"].user
        if user.has_usable_password():
            password = attrs.get("currentPassword") or ""
            if not password:
                raise serializers.ValidationError(
                    {"currentPassword": "Podaj obecne hasło, aby potwierdzić."}
                )
            if not user.check_password(password):
                raise serializers.ValidationError(
                    {"currentPassword": "Obecne hasło jest nieprawidłowe."}
                )
        return attrs
