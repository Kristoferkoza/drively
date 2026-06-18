from ..presenters.users import get_user_display_name
from .common import (
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    CourseRequirementStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalReason,
    get_required_course_document_types,
    serializers,
)
from .documents import CourseDocumentSerializer
from .enrollments.instructors import get_enrollment_instructor_payload
from .exams import CourseExamSerializer
from .lessons import DrivingLessonSerializer


def get_membership_display_name(membership):
    if membership is None:
        return ""
    return get_user_display_name(membership.user)


class InstructorAssignmentProposalSerializer(serializers.ModelSerializer):
    proposedInstructorUuid = serializers.UUIDField(source="proposed_instructor.user.uuid")
    proposedInstructorName = serializers.SerializerMethodField()
    previousPreferredInstructorUuid = serializers.UUIDField(
        source="previous_preferred_instructor.uuid",
        allow_null=True,
    )
    previousPreferredInstructorName = serializers.CharField(
        source="previous_preferred_instructor.name",
        allow_blank=True,
        allow_null=True,
    )
    previousAssignedInstructorUuid = serializers.UUIDField(
        source="previous_assigned_instructor.user.uuid",
        allow_null=True,
    )
    previousAssignedInstructorName = serializers.SerializerMethodField()
    reasonLabel = serializers.CharField(source="get_reason_display")
    createdByName = serializers.SerializerMethodField()
    responseNote = serializers.CharField(source="response_note", allow_blank=True)
    expiresAt = serializers.DateTimeField(source="expires_at")
    respondedAt = serializers.DateTimeField(source="responded_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = InstructorAssignmentProposal
        fields = (
            "uuid",
            "status",
            "reason",
            "reasonLabel",
            "proposedInstructorUuid",
            "proposedInstructorName",
            "previousPreferredInstructorUuid",
            "previousPreferredInstructorName",
            "previousAssignedInstructorUuid",
            "previousAssignedInstructorName",
            "message",
            "responseNote",
            "expiresAt",
            "respondedAt",
            "createdByName",
            "createdAt",
        )

    def get_proposedInstructorName(self, proposal):
        return get_membership_display_name(proposal.proposed_instructor)

    def get_previousAssignedInstructorName(self, proposal):
        return get_membership_display_name(proposal.previous_assigned_instructor)

    def get_createdByName(self, proposal):
        if proposal.created_by is None:
            return ""
        return get_user_display_name(proposal.created_by)


class CourseInstructorAssignmentHistorySerializer(serializers.ModelSerializer):
    previousInstructorUuid = serializers.UUIDField(
        source="previous_instructor.user.uuid",
        allow_null=True,
    )
    previousInstructorName = serializers.SerializerMethodField()
    assignedInstructorUuid = serializers.UUIDField(
        source="assigned_instructor.user.uuid",
        allow_null=True,
    )
    assignedInstructorName = serializers.SerializerMethodField()
    changedByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = CourseInstructorAssignmentHistory
        fields = (
            "uuid",
            "action",
            "previousInstructorUuid",
            "previousInstructorName",
            "assignedInstructorUuid",
            "assignedInstructorName",
            "changedByName",
            "note",
            "createdAt",
        )

    def get_previousInstructorName(self, history):
        return get_membership_display_name(history.previous_instructor)

    def get_assignedInstructorName(self, history):
        return get_membership_display_name(history.assigned_instructor)

    def get_changedByName(self, history):
        if history.changed_by is None:
            return ""
        return get_user_display_name(history.changed_by)


class SchoolStudentListItemSerializer(serializers.ModelSerializer):
    studentUuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    instructor = serializers.SerializerMethodField()
    totalPrice = serializers.IntegerField(source="total_price")
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    lessons = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "studentUuid",
            "firstName",
            "lastName",
            "fullName",
            "email",
            "phoneNumber",
            "category",
            "courseLabel",
            "status",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "instructor",
            "totalPrice",
            "progress",
            "payment",
            "lessons",
        )

    def get_fullName(self, enrollment):
        return get_user_display_name(enrollment.user)

    def get_instructor(self, enrollment):
        return get_enrollment_instructor_payload(enrollment)

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }

    def get_payment(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return {"status": "MISSING", "amount": enrollment.total_price, "paidAt": None}

        return {
            "status": payment.status,
            "amount": payment.amount,
            "paidAt": payment.paid_at,
        }

    def get_lessons(self, enrollment):
        return {
            "scheduled": getattr(enrollment, "scheduled_lessons_count", 0),
            "completed": getattr(enrollment, "completed_lessons_count", 0),
            "cancelled": getattr(enrollment, "cancelled_lessons_count", 0),
        }


class SchoolStudentListResponseSerializer(serializers.Serializer):
    items = SchoolStudentListItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class SchoolStudentDetailSerializer(SchoolStudentListItemSerializer):
    documents = serializers.SerializerMethodField()
    payments = serializers.SerializerMethodField()
    recentLessons = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    schoolNotes = serializers.SerializerMethodField()
    instructorAssignmentHistory = serializers.SerializerMethodField()
    instructorAssignmentProposals = serializers.SerializerMethodField()

    class Meta(SchoolStudentListItemSerializer.Meta):
        fields = SchoolStudentListItemSerializer.Meta.fields + (
            "documents",
            "payments",
            "recentLessons",
            "exams",
            "schoolNotes",
            "instructorAssignmentHistory",
            "instructorAssignmentProposals",
        )

    def get_documents(self, enrollment):
        documents = getattr(enrollment, "prefetched_course_documents", None)
        if documents is None:
            documents = enrollment.documents.select_related("verified_by")
        return CourseDocumentSerializer(
            documents,
            many=True,
            context={"required_document_types": get_required_course_document_types(enrollment)},
        ).data

    def get_payments(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return []
        return [
            {
                "uuid": str(payment.uuid),
                "status": payment.status,
                "amount": payment.amount,
                "provider": payment.provider,
                "providerReference": payment.provider_reference,
                "paidAt": payment.paid_at,
            }
        ]

    def get_exams(self, enrollment):
        exams = getattr(enrollment, "prefetched_course_exams", None)
        if exams is None:
            exams = enrollment.exams.select_related("enrollment", "enrollment__user").order_by(
                "scheduled_at",
                "created_at",
                "id",
            )
        return CourseExamSerializer(exams, many=True).data

    def get_schoolNotes(self, enrollment):
        try:
            requirement_status = enrollment.requirement_status
        except CourseRequirementStatus.DoesNotExist:
            return ""
        return requirement_status.notes

    def get_instructorAssignmentHistory(self, enrollment):
        history = getattr(enrollment, "prefetched_instructor_assignment_history", None)
        if history is None:
            history = enrollment.instructor_assignment_history.select_related(
                "previous_instructor",
                "previous_instructor__user",
                "assigned_instructor",
                "assigned_instructor__user",
                "changed_by",
            ).order_by("-created_at", "-id")[:10]

        return CourseInstructorAssignmentHistorySerializer(history, many=True).data


    def get_instructorAssignmentProposals(self, enrollment):
        proposals = getattr(enrollment, "prefetched_instructor_assignment_proposals", None)
        if proposals is None:
            proposals = enrollment.instructor_assignment_proposals.select_related(
                "proposed_instructor",
                "proposed_instructor__user",
                "previous_preferred_instructor",
                "previous_assigned_instructor",
                "previous_assigned_instructor__user",
                "created_by",
            ).order_by("-created_at", "-id")[:10]

        return InstructorAssignmentProposalSerializer(proposals, many=True).data

    def get_recentLessons(self, enrollment):
        lessons = getattr(enrollment, "prefetched_recent_lessons", None)
        if lessons is None:
            lessons = enrollment.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            ).order_by("-starts_at", "-id")[:10]

        return DrivingLessonSerializer(lessons, many=True).data


class SchoolStudentInstructorOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    categories = serializers.JSONField()
    activeStudentsCount = serializers.IntegerField(source="active_students_count")

    def get_fullName(self, membership):
        return get_user_display_name(membership.user)


class SchoolStudentInstructorPreferredSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(allow_null=True)
    name = serializers.CharField(allow_blank=True)
    selected = serializers.BooleanField()


class SchoolStudentInstructorPayloadSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(allow_null=True)
    name = serializers.CharField()
    phone = serializers.CharField(allow_null=True, allow_blank=True)
    assigned = serializers.BooleanField()
    assignedAt = serializers.DateTimeField(allow_null=True)
    preferred = SchoolStudentInstructorPreferredSerializer()
    assignmentNote = serializers.CharField(allow_blank=True)


class SchoolStudentInstructorOptionsResponseSerializer(serializers.Serializer):
    current = SchoolStudentInstructorPayloadSerializer()
    options = SchoolStudentInstructorOptionSerializer(many=True)


class SchoolStudentInstructorAssignmentSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    note = serializers.CharField(max_length=255, required=False, allow_blank=True)


class SchoolStudentInstructorProposalSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    reason = serializers.ChoiceField(
        choices=InstructorAssignmentProposalReason.choices,
        default=InstructorAssignmentProposalReason.LONG_WAIT,
    )
    message = serializers.CharField(required=False, allow_blank=True, max_length=1200)
    expiresAt = serializers.DateTimeField(required=False, allow_null=True)


class SchoolStudentInstructorProposalCancelSerializer(serializers.Serializer):
    note = serializers.CharField(required=False, allow_blank=True, max_length=1200)
