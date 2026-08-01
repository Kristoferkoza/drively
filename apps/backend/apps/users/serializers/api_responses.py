"""Response shapes that had no serializer, only a dict (L26-KON-02).

These endpoints answer with a literal dictionary built in the view. That is fine
at runtime and invisible in `/api/schema/`, which is what web and mobile read to
know what to expect. Declaring the shape here costs one class and makes the
contract checkable; inventing a model serializer for a two-field answer would
cost more and say less.
"""

from rest_framework import serializers

from .notifications import UserNotificationSerializer
from .profile import UserLoginEventSerializer, UserSerializer


class DetailResponseSerializer(serializers.Serializer):
    """A neutral message, and in development the link that was e-mailed.

    Password reset and address verification answer the same way whether or not
    the account exists, because a different answer is an account-enumeration
    oracle. The debug fields appear only when `EMAIL_DEBUG_LINKS` is on, so they
    are optional here rather than absent: the schema describes what a client may
    receive, and in a development environment it receives them.
    """

    detail = serializers.CharField()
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

    `lockedFields` are the ones the provider verified, so the form shows them
    read-only rather than inviting an edit the backend would refuse.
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
