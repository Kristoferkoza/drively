from rest_framework import serializers

from apps.common.throttling import get_throttle_status
from apps.users.legal import CURRENT_VERSIONS, get_pending_legal_documents
from apps.users.models import UserLoginEvent

from .birth_date import validate_birth_date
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
    termsAcceptedVersion = serializers.CharField(source="terms_accepted_version", read_only=True)
    privacyAcceptedVersion = serializers.CharField(
        source="privacy_accepted_version", read_only=True
    )
    pendingLegalDocuments = serializers.SerializerMethodField()
    currentLegalVersions = serializers.SerializerMethodField()
    emailVerifiedAt = serializers.DateTimeField(source="email_verified_at", read_only=True)
    mediaLimits = serializers.SerializerMethodField()
    # The client cannot gate an editorial screen without knowing this: the
    # moderation endpoints answer IsAdminUser, and a web app that does not know
    # the answer in advance can only show "not found" after being refused.
    isEditor = serializers.BooleanField(source="is_staff", read_only=True)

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
            "date_joined",
        )

    def get_pendingLegalDocuments(self, user):
        return get_pending_legal_documents(user)

    def get_currentLegalVersions(self, user):
        """The version each document is at right now.

        A client that does not render the documents itself cannot otherwise know
        what to send when accepting, and hardcoding the number is the mistake
        the acceptance check exists to catch (L26-MOB-A04).
        """
        return dict(CURRENT_VERSIONS)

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

            # QA-49: guardian consent depends on this date and no enrolment path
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

    def get_current(self, event):
        # Matched against the session that is asking, which the token names. An
        # old token still says false for every row, and false is the honest
        # answer there: this screen exists to make a foreign login stand out,
        # and calling the newest one "yours" hid exactly the login it was
        # built to show (L26-SEC-12).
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
        # Account deactivation cannot be reversed through the API, so accounts
        # that have a password set must confirm it again - the session alone is
        # not enough (a stolen or abandoned token should not be sufficient to
        # deactivate an account permanently). Accounts created through social
        # login (without a usable password) are exempt - they have no password
        # to verify against.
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
