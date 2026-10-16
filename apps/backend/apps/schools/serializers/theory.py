from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField

from ..models import TheoryAttendanceStatus
from ..presenters.users import get_user_display_name
from ..selectors.theory import theory_attendance_open


class TheorySessionInstructorSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    name = serializers.SerializerMethodField()

    def get_name(self, obj) -> str:
        user = obj.user
        return get_user_display_name(user)


class TheorySessionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    topic = serializers.CharField()
    location = serializers.CharField()
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at")
    notes = serializers.CharField(allow_blank=True)
    instructor = TheorySessionInstructorSerializer(allow_null=True)
    branchName = serializers.SerializerMethodField()
    presentCount = serializers.IntegerField(source="attendance_present_count", default=0)
    markedCount = serializers.IntegerField(source="attendance_marked_count", default=0)
    # The attendance service's own gate, so a row tells a class still to come from one awaiting its sheet.
    attendanceOpen = serializers.SerializerMethodField()

    def get_branchName(self, obj) -> str:
        return obj.branch.name if obj.branch_id else ""

    def get_attendanceOpen(self, obj) -> bool:
        return theory_attendance_open(obj)


class TheorySessionListResponseSerializer(serializers.Serializer):
    items = TheorySessionSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    # Whether the list was narrowed to the caller's own classes rather than the
    # school's schedule genuinely having no rows, which the empty state says.
    scopedToOwnSessions = serializers.BooleanField()


class TheorySessionWriteSerializer(serializers.Serializer):
    topic = serializers.CharField(max_length=200)
    location = serializers.CharField(max_length=200)
    startsAt = BoundedDateTimeField()
    endsAt = BoundedDateTimeField()
    notes = serializers.CharField(max_length=2000, allow_blank=True, required=False)
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    # required exactly when the planner is assigned to more than one
    # branch; the service decides, see `resolve_creation_branch`.
    branchUuid = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs):
        if attrs["endsAt"] <= attrs["startsAt"]:
            raise serializers.ValidationError(
                {"endsAt": "Koniec zajęć musi być późniejszy niż początek."},
                code="end_before_start",
            )
        return attrs


class TheoryAttendanceStudentSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(source="uuid")
    fullName = serializers.SerializerMethodField()
    category = serializers.CharField()

    def get_fullName(self, obj) -> str:
        user = obj.user
        return get_user_display_name(user)


class TheoryAttendanceEntrySerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    fullName = serializers.SerializerMethodField()
    status = serializers.CharField()
    note = serializers.CharField(allow_blank=True)

    def get_fullName(self, obj) -> str:
        user = obj.enrollment.user
        return get_user_display_name(user)


class TheorySessionDetailSerializer(serializers.Serializer):
    session = TheorySessionSerializer()
    attendance = TheoryAttendanceEntrySerializer(many=True)
    candidates = TheoryAttendanceStudentSerializer(many=True)
    canManage = serializers.BooleanField()


class TheoryAttendanceWriteEntrySerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField()
    status = serializers.ChoiceField(choices=TheoryAttendanceStatus.choices)
    note = serializers.CharField(max_length=255, allow_blank=True, required=False)


class TheoryAttendanceWriteSerializer(serializers.Serializer):
    entries = TheoryAttendanceWriteEntrySerializer(many=True)
