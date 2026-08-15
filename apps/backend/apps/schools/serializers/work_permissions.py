from rest_framework import serializers

from ..permissions import EMPTY_WORK_PERMISSIONS


class WorkPermissionsSerializerMixin:
    permissions = serializers.SerializerMethodField()

    def get_permissions(self, membership):
        return {**EMPTY_WORK_PERMISSIONS, **(membership.permissions or {})}
