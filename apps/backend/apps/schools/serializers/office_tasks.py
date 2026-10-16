from rest_framework import serializers

from apps.common.date_fields import BoundedDateField


class OfficeTaskSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    title = serializers.CharField()
    note = serializers.CharField(allow_blank=True)
    dueOn = serializers.DateField(allow_null=True)
    status = serializers.CharField()
    isOverdue = serializers.BooleanField()
    assigneeName = serializers.CharField(allow_blank=True)
    studentName = serializers.CharField(allow_blank=True)
    studentCourseUuid = serializers.UUIDField(allow_null=True)
    completedAt = serializers.DateTimeField(allow_null=True)


class OfficeTaskListSerializer(serializers.Serializer):
    tasks = OfficeTaskSerializer(many=True)
    openCount = serializers.IntegerField()
    overdueCount = serializers.IntegerField()


class OfficeTaskCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=160)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)
    dueOn = BoundedDateField(required=False, allow_null=True)
    assigneeUuid = serializers.UUIDField(required=False, allow_null=True)
    courseUuid = serializers.UUIDField(required=False, allow_null=True)
    # which branch the task is filed in, on the branch rule. Optional
    # here and required by the resolver only when the creator has a choice to
    # make, so a one-branch office never sees a field with one option.
    branchUuid = serializers.UUIDField(required=False, allow_null=True)


class OfficeTaskUpdateSerializer(serializers.Serializer):
    done = serializers.BooleanField()
