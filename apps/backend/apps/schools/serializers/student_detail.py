from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import get_school_granted_expiry

from ..capabilities import has_capability
from ..models import (
    CourseInstructorAssignmentHistory,
    CourseRequirementStatus,
)
from ..presenters.users import get_user_display_name
from ..selectors.student_wait_estimates import (
    build_school_student_wait_estimate,
)
from ..services.readiness import get_required_course_document_types
from .documents import CourseDocumentSerializer
from .exam_reads import CourseExamSerializer
from .instructor_proposals import (
    InstructorAssignmentProposalSerializer,
    get_membership_display_name,
)
from .lessons import DrivingLessonSerializer
from .student_practice_balance import (
    SchoolStudentPracticeBalanceSerializer,
    build_school_student_practice_balance,
)
from .student_risks import (
    SchoolStudentRiskSerializer,
    build_school_student_risks,
    without_payment_actions,
)
from .student_timeline import (
    SchoolStudentTimelineItemSerializer,
    build_school_student_timeline,
)
from .students import SchoolStudentListItemSerializer, SchoolStudentWaitEstimateSerializer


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

    def get_previousInstructorName(self, history) -> str:
        return get_membership_display_name(history.previous_instructor)

    def get_assignedInstructorName(self, history) -> str:
        return get_membership_display_name(history.assigned_instructor)

    def get_changedByName(self, history) -> str:
        if history.changed_by is None:
            return ""
        return get_user_display_name(history.changed_by)


class StudentCardLessonSerializer(DrivingLessonSerializer):
    # The reader teaches this lesson, so the card can mark it as theirs.
    isOwnLesson = serializers.SerializerMethodField()

    class Meta(DrivingLessonSerializer.Meta):
        fields = (*DrivingLessonSerializer.Meta.fields, "isOwnLesson")

    def get_isOwnLesson(self, lesson) -> bool:
        membership = self.context.get("membership")
        return bool(membership and lesson.instructor_id == membership.id)


def order_upcoming_first(lessons, now):
    """The lesson still ahead nearest first, then the ones gone by, newest first."""
    upcoming = sorted(
        (lesson for lesson in lessons if lesson.ends_at > now),
        key=lambda lesson: (lesson.starts_at, lesson.id),
    )
    past = sorted(
        (lesson for lesson in lessons if lesson.ends_at <= now),
        key=lambda lesson: (lesson.starts_at, lesson.id),
        reverse=True,
    )
    return upcoming + past


class SchoolStudentDetailSerializer(SchoolStudentListItemSerializer):
    documents = serializers.SerializerMethodField()
    payments = serializers.SerializerMethodField()
    recentLessons = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    schoolNotes = serializers.SerializerMethodField()
    instructorAssignmentHistory = serializers.SerializerMethodField()
    instructorAssignmentProposals = serializers.SerializerMethodField()
    risks = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()
    waitEstimate = serializers.SerializerMethodField()
    practiceBalance = serializers.SerializerMethodField()
    accountActivated = serializers.SerializerMethodField()
    theoryAccessUntil = serializers.SerializerMethodField()

    class Meta(SchoolStudentListItemSerializer.Meta):
        fields = (
            *SchoolStudentListItemSerializer.Meta.fields,
            "documents",
            "payments",
            "recentLessons",
            "exams",
            "schoolNotes",
            "instructorAssignmentHistory",
            "instructorAssignmentProposals",
            "risks",
            "timeline",
            "waitEstimate",
            "practiceBalance",
            "accountActivated",
            "theoryAccessUntil",
        )

    def get_accountActivated(self, enrollment) -> bool:
        """Whether this learner is using the account, rather than merely having one.

        The panel offers an invitation exactly while this is false, and once the account is somebody's their password is their business.
        """
        user = enrollment.user
        return bool(user.email_verified_at) or user.has_usable_password()

    @extend_schema_field(serializers.DateTimeField(allow_null=True))
    def get_theoryAccessUntil(self, enrollment) -> str | None:
        """The end of the theory access this school opened, so the card offers a new date rather than a second grant."""
        expires_at = get_school_granted_expiry(
            enrollment.user, THEORY_ACCESS_ENTITLEMENT, enrollment.school.uuid
        )
        return serializers.DateTimeField().to_representation(expires_at) if expires_at else None

    @extend_schema_field(CourseDocumentSerializer(many=True))
    def get_documents(self, enrollment):
        documents = getattr(enrollment, "prefetched_course_documents", None)
        if documents is None:
            documents = enrollment.documents.select_related(
                "verified_by", "enrollment__requirement_status"
            )
        return CourseDocumentSerializer(
            documents,
            many=True,
            context={"required_document_types": get_required_course_document_types(enrollment)},
        ).data

    @extend_schema_field(serializers.ListField(child=serializers.DictField(), allow_null=True))
    def get_payments(self, enrollment):
        """The payment ledger is financial end to end, so it is withheld whole.

        A ledger entry exists to state an amount, so stripping it would leave noise pretending to be data. Withheld is null, like `totalPrice`, so an empty list means only that nothing was paid.
        """
        if not self._can_read_money():
            return None
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return []
        return [
            {
                "uuid": str(payment.uuid),
                "status": payment.status,
                "amount": payment.amount,
                "refundedAmount": payment.refunded_amount,
                "provider": payment.provider,
                "providerReference": payment.provider_reference,
                "paidAt": payment.paid_at,
                "refundedAt": payment.refunded_at,
            }
        ]

    @extend_schema_field(CourseExamSerializer(many=True))
    def get_exams(self, enrollment):
        exams = getattr(enrollment, "prefetched_course_exams", None)
        if exams is None:
            exams = enrollment.exams.select_related("enrollment", "enrollment__user").order_by(
                "scheduled_at",
                "created_at",
                "id",
            )
        return CourseExamSerializer(exams, many=True).data

    def get_schoolNotes(self, enrollment) -> str:
        try:
            requirement_status = enrollment.requirement_status
        except CourseRequirementStatus.DoesNotExist:
            return ""
        return requirement_status.notes

    @extend_schema_field(CourseInstructorAssignmentHistorySerializer(many=True))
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

    @extend_schema_field(InstructorAssignmentProposalSerializer(many=True))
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

    @extend_schema_field(SchoolStudentRiskSerializer(many=True))
    def get_risks(self, enrollment):
        risks = build_school_student_risks(enrollment)
        # The schedule is the front desk's (students:manage), the online payments
        # finance's; whoever opens neither gets the risk without the link.
        membership = self.context.get("membership")
        if not (self._can_read_money() or has_capability(membership, "students:manage")):
            risks = without_payment_actions(risks)
        return SchoolStudentRiskSerializer(risks, many=True).data

    @extend_schema_field(SchoolStudentTimelineItemSerializer(many=True))
    def get_timeline(self, enrollment):
        timeline = build_school_student_timeline(enrollment)
        return SchoolStudentTimelineItemSerializer(timeline, many=True).data

    @extend_schema_field(SchoolStudentWaitEstimateSerializer)
    def get_waitEstimate(self, enrollment):
        estimate = build_school_student_wait_estimate(enrollment)
        return SchoolStudentWaitEstimateSerializer(estimate).data

    @extend_schema_field(SchoolStudentPracticeBalanceSerializer)
    def get_practiceBalance(self, enrollment):
        balance = build_school_student_practice_balance(enrollment)
        return SchoolStudentPracticeBalanceSerializer(balance).data

    @extend_schema_field(StudentCardLessonSerializer(many=True))
    def get_recentLessons(self, enrollment):
        lessons = getattr(enrollment, "prefetched_recent_lessons", None)
        if lessons is None:
            lessons = enrollment.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "completed_by",
                "no_show_marked_by",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            )

        return StudentCardLessonSerializer(
            order_upcoming_first(lessons, timezone.now()),
            many=True,
            context={"membership": self.context.get("membership")},
        ).data
