from .common import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLessonStatus,
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    WorkPermissionsSerializerMixin,
    build_date_exceptions,
    build_weekly_availability,
    get_user_display_name,
    serializers,
)
from .lessons import DrivingLessonSerializer


class SchoolStaffMemberSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    status = serializers.SerializerMethodField()
    joinDate = serializers.SerializerMethodField()
    schoolUuid = serializers.UUIDField(source="school.uuid")

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "position",
            "status",
            "joinDate",
            "permissions",
            "schoolUuid",
        )

    def get_status(self, membership):
        return "ACTIVE" if membership.is_active else "INACTIVE"

    def get_joinDate(self, membership):
        return membership.created_at.date().isoformat()


class StaffStudentSummarySerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    fullName = serializers.CharField()
    email = serializers.EmailField()
    category = serializers.CharField()
    courseLabel = serializers.CharField()
    nextLessonAt = serializers.DateTimeField(allow_null=True)


class SchoolStaffDetailSerializer(SchoolStaffMemberSerializer):
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    categories = serializers.JSONField()
    activeStudents = serializers.SerializerMethodField()
    upcomingLessons = serializers.SerializerMethodField()
    lessonHistory = serializers.SerializerMethodField()
    weeklyAvailability = serializers.SerializerMethodField()
    dateExceptions = serializers.SerializerMethodField()

    class Meta(SchoolStaffMemberSerializer.Meta):
        fields = SchoolStaffMemberSerializer.Meta.fields + (
            "phoneNumber",
            "categories",
            "activeStudents",
            "upcomingLessons",
            "lessonHistory",
            "weeklyAvailability",
            "dateExceptions",
        )

    def _lessons(self, membership, attr, status=None, limit=8):
        lessons = getattr(membership, attr, None)
        if lessons is None:
            queryset = membership.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            )
            if status is not None:
                queryset = queryset.filter(status=status)
            lessons = queryset.order_by("starts_at", "id")[:limit]
        return DrivingLessonSerializer(list(lessons)[:limit], many=True).data

    def get_activeStudents(self, membership):
        enrollments = getattr(membership, "prefetched_active_student_enrollments", None)
        if enrollments is None:
            enrollments = (
                CourseEnrollment.objects.filter(
                    school=membership.school,
                    driving_lessons__instructor=membership,
                    status=CourseEnrollmentStatus.ACTIVE,
                )
                .select_related("user")
                .distinct()
                .order_by("user__last_name", "user__first_name", "user__email")[:8]
            )
        return StaffStudentSummarySerializer(
            [
                {
                    "uuid": enrollment.uuid,
                    "fullName": get_user_display_name(enrollment.user),
                    "email": enrollment.user.email,
                    "category": enrollment.category,
                    "courseLabel": enrollment.course_label,
                    "nextLessonAt": enrollment.next_lesson_at,
                }
                for enrollment in enrollments
            ],
            many=True,
        ).data

    def get_upcomingLessons(self, membership):
        return self._lessons(
            membership,
            "prefetched_upcoming_staff_lessons",
            status=DrivingLessonStatus.SCHEDULED,
            limit=8,
        )

    def get_lessonHistory(self, membership):
        lessons = getattr(membership, "prefetched_staff_lesson_history", None)
        if lessons is None:
            lessons = membership.driving_lessons.exclude(
                status=DrivingLessonStatus.SCHEDULED,
            ).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            ).order_by("-starts_at", "-id")[:8]
        return DrivingLessonSerializer(list(lessons)[:8], many=True).data

    def get_weeklyAvailability(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=True)
        return build_weekly_availability(slots)

    def get_dateExceptions(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=False)
        return build_date_exceptions(slots)


class SchoolStaffListResponseSerializer(serializers.Serializer):
    items = SchoolStaffMemberSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    pendingRequestsCount = serializers.IntegerField(min_value=0)


class SchoolStaffJoinRequestSerializer(serializers.ModelSerializer):
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    requestDate = serializers.DateTimeField(source="requested_at")

    class Meta:
        model = SchoolStaffJoinRequest
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "phoneNumber",
            "requestDate",
            "status",
        )


class SchoolStaffJoinRequestCreateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32, write_only=True)

    default_error_messages = {
        "invalid_code": "Nie znaleziono aktywnej szkoły o podanym kodzie.",
        "already_member": "Jesteś już pracownikiem tej szkoły.",
    }

    def validate_code(self, value):
        normalized_code = "".join(ch for ch in value.upper() if ch.isalnum())
        if len(normalized_code) != 10:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        school = DrivingSchool.objects.filter(
            join_code=normalized_code,
            is_active=True,
        ).first()
        if school is None:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        return school

    def validate(self, attrs):
        request = self.context["request"]
        school = attrs["code"]

        if SchoolStaffMembership.objects.filter(
            user=request.user,
            school=school,
            is_active=True,
        ).exists():
            raise serializers.ValidationError(self.error_messages["already_member"])

        attrs["school"] = school
        attrs["existingRequest"] = SchoolStaffJoinRequest.objects.filter(
            user=request.user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
        ).first()
        return attrs

    def create(self, validated_data):
        existing_request = validated_data.get("existingRequest")
        if existing_request is not None:
            self.request_created = False
            return existing_request

        self.request_created = True
        return SchoolStaffJoinRequest.objects.create(
            user=self.context["request"].user,
            school=validated_data["school"],
        )

    def to_representation(self, instance):
        return SchoolStaffJoinRequestSerializer(instance).data
