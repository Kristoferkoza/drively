"""Response shapes that had no serializer, only a dict.

A literal dictionary is invisible in `/api/schema/`, which is what web and mobile read, and declaring the shape costs one class where a model serializer for a two-field answer would cost more and say less.
"""

from rest_framework import serializers

from .notifications import UserNotificationSerializer
from .profile import UserLoginEventSerializer, UserSerializer


class DetailResponseSerializer(serializers.Serializer):
    """A neutral message, how long an e-mailed link works, and in development the link itself.

    Reset and verification answer the same way whether the account exists or not, and the debug fields are optional rather than absent: the schema describes what a client may receive.
    """

    detail = serializers.CharField()
    linkLifetime = serializers.CharField(required=False)
    debugResetUrl = serializers.CharField(required=False)
    debugEmailVerificationUrl = serializers.CharField(required=False)


class NotificationReadResponseSerializer(serializers.Serializer):
    notification = UserNotificationSerializer()
    unreadCount = serializers.IntegerField()


class NotificationReadAllResponseSerializer(serializers.Serializer):
    updatedCount = serializers.IntegerField()
    unreadCount = serializers.IntegerField()


class ProfileSecurityResponseSerializer(serializers.Serializer):
    loginHistory = UserLoginEventSerializer(many=True)


class AuthSessionResponseSerializer(serializers.Serializer):
    """The pair of tokens plus the account they belong to."""

    refresh = serializers.CharField()
    access = serializers.CharField()
    user = UserSerializer()


class SocialOnboardingPreviewSerializer(serializers.Serializer):
    """What the provider told us about the person, before they confirm it.

    `lockedFields` are the ones the provider verified, shown read-only rather than inviting an edit the backend would refuse.
    """

    provider = serializers.CharField()
    email = serializers.EmailField()
    firstName = serializers.CharField(allow_blank=True)
    lastName = serializers.CharField(allow_blank=True)
    avatarUrl = serializers.CharField(allow_blank=True)
    lockedFields = serializers.ListField(child=serializers.CharField())


class AvatarUploadSerializer(serializers.Serializer):
    """One image field, named the way the view reads it from request.FILES."""

    image = serializers.ImageField()
