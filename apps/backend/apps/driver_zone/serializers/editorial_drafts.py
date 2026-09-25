from rest_framework import serializers

from .post_mixins import DriverZoneLegalChangeFieldsMixin


class DriverZoneEditorialDraftSerializer(DriverZoneLegalChangeFieldsMixin):
    """What the editorial agent may say about a legal change.

    Everything here describes the change itself: no `status` and no `publishedAt`, which is the one thing the caller must never be able to say.
    """

    title = serializers.CharField(max_length=180)
    excerpt = serializers.CharField(max_length=280)
    content = serializers.CharField()


class DriverZoneEditorialDraftResponseSerializer(serializers.Serializer):
    """What the agent gets back: where the draft went, and that it is not live."""

    uuid = serializers.UUIDField()
    status = serializers.CharField()
    statusLabel = serializers.CharField()
