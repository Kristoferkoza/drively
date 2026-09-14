from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ..permissions import EMPTY_WORK_PERMISSIONS


class WorkPermissionsSerializerMixin:
    permissions = serializers.SerializerMethodField()

    @extend_schema_field(serializers.DictField())
    def get_permissions(self, membership):
        return {**EMPTY_WORK_PERMISSIONS, **(membership.permissions or {})}
