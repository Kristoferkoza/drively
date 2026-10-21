from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.throttling import get_throttle_status
from apps.driver_zone.permissions import IsDriverZoneModerator
from apps.users.legal import CURRENT_VERSIONS, get_pending_legal_documents
from apps.users.models import UserLoginEvent
from apps.users.names import name_validator

from .birth_date import validate_birth_date
from .common import User


class UserSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(read_only=True)
    # Optional in a PATCH, but an account that has a name cannot be edited back to none.
    firstName = serializers.CharField(
        source="first_name",
        max_length=150,
        required=False,
        validators=[name_validator],
        error_messages={"blank": "Imię jest wymagane."},
    )
    lastName = serializers.CharField(
        source="last_name",
        max_length=150,
        required=False,
        validators=[name_validator],
        error_messages={"blank": "Nazwisko jest wymagane."},
    )
    birthDate = serializers.DateField(source="birth_date", required=False, allow_null=True)
    avatarUrl = serializers.URLField(source="avatar_url", read_only=True, allow_blank=True)
    dataConfirmedAt = serializers.DateTimeField(source="data_confirmed_at", read_only=True)
    termsAcceptedAt = serializers.DateTimeField(source="terms_accepted_at", read_only=True)
    privacyAcceptedAt = serializers.DateTimeField(source="privacy_accepted_at", read_only=True)
    termsAcceptedVersion = serializers.CharField(source="terms_accepted_version", read_only=True)
    privacyAcceptedVersion = serializers.CharField(
        source="privacy_accepted_version", read_only=True
    )
    pendingLegalDocuments = serializers.SerializerMethodField()
    currentLegalVersions = serializers.SerializerMethodField()
    emailVerifiedAt = serializers.DateTimeField(source="email_verified_at", read_only=True)
    mediaLimits = serializers.SerializerMethodField()
    # The client cannot gate an editorial screen without knowing this: the
    # moderation endpoints answer IsDriverZoneModerator, and a web app that does
    # not know the answer in advance can only show "not found" after being refused.
    isEditor = serializers.SerializerMethodField()
    # A social-login account has no password, and deleting the account asks for
    # one only where there is one to check.
    hasPassword = serializers.BooleanField(source="has_usable_password", read_only=True)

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
            "termsAcceptedVersion",
            "privacyAcceptedVersion",
            "pendingLegalDocuments",
            "currentLegalVersions",
            "emailVerifiedAt",
            "mediaLimits",
            "isEditor",
            "hasPassword",
            "date_joined",
        )
        read_only_fields = (
            "id",
            "uuid",
            "email",
            "dataConfirmedAt",
            "termsAcceptedAt",
            "privacyAcceptedAt",
            "termsAcceptedVersion",
            "privacyAcceptedVersion",
            "pendingLegalDocuments",
            "currentLegalVersions",
            "emailVerifiedAt",
            "mediaLimits",
            "isEditor",
            "hasPassword",
            "date_joined",
        )

    def get_isEditor(self, user) -> bool:
        return IsDriverZoneModerator.granted_to(user)

    def get_pendingLegalDocuments(self, user) -> list[str]:
        return get_pending_legal_documents(user)

    @extend_schema_field(serializers.DictField())
    def get_currentLegalVersions(self, user):
        """The version each document is at right now.

        A client that does not render the documents cannot otherwise know what to send, and hardcoding the number is what the acceptance check catches.
        """
        return dict(CURRENT_VERSIONS)

    @extend_schema_field(serializers.DictField())
    def get_mediaLimits(self, user):
        return {
            "avatar": get_throttle_status("profile_avatar_upload", user.pk),
        }

    def validate_birthDate(self, value):
        return validate_birth_date(value)

    def update(self, instance, validated_data):
        previous_birth_date = instance.birth_date
        user = super().update(instance, validated_data)
        if user.birth_date != previous_birth_date:
            # Imported here, not at module level: apps.schools imports this app,
            # so the dependency only runs the other way when it is actually
            # needed. Same shape as apps.users.services.anonymization.
            from apps.schools.services.readiness import (
                sync_documents_after_birth_date_change,
            )

            # guardian consent depends on this date and no enrolment path
            # collects it, so the profile is where the answer first exists.
            sync_documents_after_birth_date_change(user)
        return user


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

    def get_current(self, event) -> bool:
        # Matched against the session the token names, and an old token says
        # false everywhere: calling the newest login "yours" hid exactly the
        # foreign login this screen exists to show.
        current = self.context.get("current_login_event_uuid")
        return bool(current) and str(event.uuid) == str(current)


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

    def get_status(self, user) -> str:
        return "ACTIVE" if user.is_active else "INACTIVE"

    def get_verificationStatus(self, user) -> str:
        return "VERIFIED" if user.email_verified_at else "UNVERIFIED"

    def get_twoFactorEnabled(self, user) -> bool:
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
            raise serializers.ValidationError(
                "Wpisz „USUŃ KONTO”, aby potwierdzić.", code="confirmation_phrase_required"
            )
        return value

    def validate(self, attrs):
        # Deactivation cannot be reversed through the API, so a password is
        # confirmed again where there is one: a stolen token must not be enough.
        # A social-login account has none to verify against.
        user = self.context["request"].user
        if user.has_usable_password():
            password = attrs.get("currentPassword") or ""
            if not password:
                raise serializers.ValidationError(
                    {"currentPassword": "Podaj obecne hasło, aby potwierdzić."},
                    code="current_password_required",
                )
            if not user.check_password(password):
                raise serializers.ValidationError(
                    {"currentPassword": "Obecne hasło jest nieprawidłowe."},
                    code="current_password_invalid",
                )
        return attrs
