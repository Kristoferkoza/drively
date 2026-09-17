from datetime import datetime
from decimal import Decimal

from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import get_school_granted_expiry

from ..models import (
    CourseDocumentStatus,
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    CourseRequirementStatus,
    DataSensitivity,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
    SchoolStaffMembershipStatus,
)
from ..presenters.users import get_user_display_name
from ..selectors.theory import get_theory_attendance_summary
from ..sensitivity import can_read_sensitivity
from ..services.readiness import get_required_course_document_types
from .documents import CourseDocumentSerializer
from .enrollments.instructors import get_enrollment_instructor_payload
from .exams import CourseExamSerializer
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
)
from .student_timeline import (
    SchoolStudentTimelineItemSerializer,
    build_school_student_timeline,
)
from .student_wait_estimates import (
    build_school_student_wait_estimate,
    get_enrollment_waiting_days,
)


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


class SchoolStudentWaitEstimateSerializer(serializers.Serializer):
    level = serializers.CharField()
    label = serializers.CharField()
    description = serializers.CharField()
    queuePosition = serializers.IntegerField(allow_null=True)
    waitingStudentsCount = serializers.IntegerField(min_value=0)
    instructorActiveStudentsCount = serializers.IntegerField(allow_null=True, min_value=0)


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
    nextLessonAt = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    totalPrice = serializers.SerializerMethodField()
    prepaidBeforeImport = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    lessons = serializers.SerializerMethodField()

    def get_nextLessonAt(self, enrollment) -> datetime | None:
        """The next lesson, or nothing once that date has gone by.

        `next_lesson_at` is written when a lesson is settled, so an unsettled one leaves the column pointing at a date already past, and a stale value answers empty.
        """
        next_lesson_at = enrollment.next_lesson_at
        if next_lesson_at is None or next_lesson_at < timezone.now():
            return None

        return next_lesson_at

    def _can_read_money(self) -> bool:
        """Money needs the finance capability, not merely students:view.

        Fails closed without a membership, a serializer that cannot tell who is asking having no business answering with amounts.
        """
        return can_read_sensitivity(self.context.get("membership"), DataSensitivity.FINANCIAL)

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
            "prepaidBeforeImport",
            "progress",
            "payment",
            "lessons",
        )

    def get_fullName(self, enrollment) -> str:
        return get_user_display_name(enrollment.user)

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_instructor(self, enrollment):
        return get_enrollment_instructor_payload(enrollment)

    @extend_schema_field(serializers.DictField())
    def get_progress(self, enrollment):
        # The register's hours win, and theory_done stands in only for a school
        # that keeps no register at all: it stopped being written when the
        # attendance register shipped.
        theory_summaries = self.context.get("theory_attendance_summaries")
        if theory_summaries is not None:
            _, theory_total, theory_hours = theory_summaries.get(enrollment.id, (0, 0, 0))
        else:
            _, theory_total, theory_hours = get_theory_attendance_summary(enrollment)
        theory_done = theory_hours if theory_total else enrollment.theory_done

        return {
            "theory": {
                "done": theory_done,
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

    def get_totalPrice(self, enrollment) -> Decimal | None:
        return enrollment.total_price if self._can_read_money() else None

    def get_prepaidBeforeImport(self, enrollment) -> Decimal | None:
        """What this learner paid their school before it moved in.

        The same gate as the course price, because it says what somebody owes, and it appears in no finance report.
        """
        return enrollment.prepaid_before_import if self._can_read_money() else None

    @extend_schema_field(serializers.DictField())
    def get_payment(self, enrollment):
        """Payment state stays; the amount is what classification withholds.

        Whether a course is paid for is operational and the office schedules around it, so only the amount drops.
        """
        payment = getattr(enrollment, "payment", None)
        can_read_money = self._can_read_money()

        if payment is None:
            return {
                "status": "MISSING",
                "amount": enrollment.total_price if can_read_money else None,
                "refundedAmount": 0 if can_read_money else None,
                "paidAt": None,
                "refundedAt": None,
            }

        return {
            "status": payment.status,
            "amount": payment.amount if can_read_money else None,
            "refundedAmount": payment.refunded_amount if can_read_money else None,
            "paidAt": payment.paid_at,
            "refundedAt": payment.refunded_at,
        }

    @extend_schema_field(serializers.DictField())
    def get_lessons(self, enrollment):
        return {
            "scheduled": getattr(enrollment, "scheduled_lessons_count", 0),
            "completed": getattr(enrollment, "completed_lessons_count", 0),
            "cancelled": getattr(enrollment, "cancelled_lessons_count", 0),
            "noShow": getattr(enrollment, "no_show_lessons_count", 0),
        }


class SchoolStudentListResponseSerializer(serializers.Serializer):
    items = SchoolStudentListItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    # Counted over the filter, not over the page on screen.
    activeCount = serializers.IntegerField(min_value=0)
    withoutInstructorCount = serializers.IntegerField(min_value=0)
    unpaidCount = serializers.IntegerField(min_value=0)


class SchoolStudentWaitingInstructorItemSerializer(SchoolStudentListItemSerializer):
    preferredInstructorUuid = serializers.UUIDField(
        source="preferred_instructor.user.uuid",
        allow_null=True,
    )
    waitingSince = serializers.DateField(source="started_at")
    waitingDays = serializers.SerializerMethodField()
    waitEstimate = serializers.SerializerMethodField()
    preferredInstructorName = serializers.SerializerMethodField()
    waitingForLabel = serializers.SerializerMethodField()
    formalities = serializers.SerializerMethodField()
    activeProposal = serializers.SerializerMethodField()
    actionHint = serializers.SerializerMethodField()

    class Meta(SchoolStudentListItemSerializer.Meta):
        fields = SchoolStudentListItemSerializer.Meta.fields + (
            "preferredInstructorUuid",
            "waitingSince",
            "waitingDays",
            "waitEstimate",
            "preferredInstructorName",
            "waitingForLabel",
            "formalities",
            "activeProposal",
            "actionHint",
        )

    def get_waitingDays(self, enrollment) -> int:
        return get_enrollment_waiting_days(enrollment)

    @extend_schema_field(SchoolStudentWaitEstimateSerializer)
    def get_waitEstimate(self, enrollment):
        estimates = self.context.get("wait_estimates")
        estimate = estimates.get(enrollment.id) if estimates is not None else None
        if estimate is None:
            estimate = build_school_student_wait_estimate(enrollment)
        return SchoolStudentWaitEstimateSerializer(estimate).data

    def get_preferredInstructorName(self, enrollment) -> str:
        if enrollment.preferred_instructor_id:
            return get_membership_display_name(enrollment.preferred_instructor)
        return enrollment.preferred_instructor_name

    def get_waitingForLabel(self, enrollment) -> str:
        preferred_name = self.get_preferredInstructorName(enrollment)
        if preferred_name:
            return f"Oczekuje na {preferred_name}"
        return "Oczekuje na przypisanie dowolnego instruktora"

    @extend_schema_field(serializers.DictField())
    def get_formalities(self, enrollment):
        required_types = self.context.get("required_types_by_enrollment", {}).get(enrollment.pk)
        if required_types is None:
            required_types = get_required_course_document_types(enrollment)
        documents = getattr(enrollment, "prefetched_course_documents", None)
        if documents is None:
            documents = enrollment.documents.all()
        documents_by_type = {document.type: document for document in documents}

        accepted_count = 0
        missing_count = 0
        needs_correction = False
        for document_type in required_types:
            document = documents_by_type.get(document_type)
            if document is None or document.status == CourseDocumentStatus.MISSING:
                missing_count += 1
                continue
            if document.status == CourseDocumentStatus.ACCEPTED:
                accepted_count += 1
                continue
            if document.status in (
                CourseDocumentStatus.NEEDS_CORRECTION,
                CourseDocumentStatus.REJECTED,
            ):
                needs_correction = True

        if missing_count == 0 and not needs_correction:
            status = "READY"
            label = "Formalności kompletne"
        elif needs_correction:
            status = "NEEDS_CORRECTION"
            label = "Dokumenty do poprawy"
        else:
            status = "MISSING_DOCUMENTS"
            label = "Braki formalne"

        return {
            "status": status,
            "label": label,
            "missingCount": missing_count,
            "acceptedCount": accepted_count,
            "requiredCount": len(required_types),
        }

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_activeProposal(self, enrollment):
        proposals = getattr(
            enrollment,
            "prefetched_active_instructor_assignment_proposals",
            None,
        )
        if proposals is None:
            proposals = enrollment.instructor_assignment_proposals.filter(
                status=InstructorAssignmentProposalStatus.PENDING,
            ).select_related("proposed_instructor", "proposed_instructor__user")
        proposal = next(iter(proposals), None)
        if proposal is None:
            return None

        return {
            "uuid": proposal.uuid,
            "proposedInstructorName": get_membership_display_name(proposal.proposed_instructor),
            "reason": proposal.reason,
            "reasonLabel": proposal.get_reason_display(),
            "expiresAt": proposal.expires_at,
            "createdAt": proposal.created_at,
        }

    def get_actionHint(self, enrollment) -> str:
        active_proposal = self.get_activeProposal(enrollment)
        if active_proposal:
            return "Poczekaj na decyzję kursanta albo anuluj propozycję."
        if self.get_preferredInstructorName(enrollment):
            return "Przypisz preferowanego instruktora albo zaproponuj krótsze oczekiwanie."
        return "Przypisz dostępnego instruktora i zaplanuj pierwszą jazdę."


class SchoolStudentWaitingInstructorResponseSerializer(serializers.Serializer):
    items = SchoolStudentWaitingInstructorItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    withPreferenceCount = serializers.IntegerField(min_value=0)
    withActiveProposalCount = serializers.IntegerField(min_value=0)
    longWaitCount = serializers.IntegerField(min_value=0)


class SchoolPreferredInstructorQueueInstructorSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    name = serializers.SerializerMethodField()
    categories = serializers.JSONField()
    isActive = serializers.SerializerMethodField()

    def get_name(self, membership) -> str:
        return get_membership_display_name(membership)

    def get_isActive(self, membership) -> bool:
        return membership.status == SchoolStaffMembershipStatus.ACTIVE


class SchoolPreferredInstructorQueueResponseSerializer(serializers.Serializer):
    instructor = SchoolPreferredInstructorQueueInstructorSerializer()
    items = SchoolStudentWaitingInstructorItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    withPreferenceCount = serializers.IntegerField(min_value=0)
    withActiveProposalCount = serializers.IntegerField(min_value=0)
    longWaitCount = serializers.IntegerField(min_value=0)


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
        fields = SchoolStudentListItemSerializer.Meta.fields + (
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

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_payments(self, enrollment):
        """The payment ledger is financial end to end, so it is withheld whole.

        A ledger entry exists to state an amount, so stripping it would leave noise pretending to be data.
        """
        payment = getattr(enrollment, "payment", None)
        if payment is None or not self._can_read_money():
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

    @extend_schema_field(DrivingLessonSerializer(many=True))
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
            ).order_by("-starts_at", "-id")[:10]

        return DrivingLessonSerializer(lessons, many=True).data


class SchoolStudentInstructorOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    categories = serializers.JSONField()
    activeStudentsCount = serializers.IntegerField(source="active_students_count")

    def get_fullName(self, membership) -> str:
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
    # Only read when the assignment goes against the learner's pick; the service
    # refuses without it rather than letting the panel decide whether to ask.
    overrideReason = serializers.CharField(max_length=255, required=False, allow_blank=True)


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


class SchoolStudentEnrollmentCreateSerializer(serializers.Serializer):
    """The office putting a learner on a course.

    The e-mail and nothing else, because it covers both cases and a picker over existing people would be a search surface over everyone's addresses.
    """

    email = serializers.EmailField()
    firstName = serializers.CharField(max_length=150)
    lastName = serializers.CharField(max_length=150)
    phone = serializers.CharField(required=False, allow_blank=True, max_length=32)

    offerUuid = serializers.UUIDField()
    variantUuid = serializers.UUIDField(required=False, allow_null=True)
    # Whole zloty, like every other price in the panel. Zero is allowed: a
    # school settling outside the system still records the enrolment, and a
    # price it has not agreed yet is nearer to nothing than to a guess.
    totalPrice = serializers.IntegerField(min_value=0)
    startedAt = serializers.DateField(required=False, allow_null=True)
    # required exactly when the office is assigned to more than one
    # branch; the service decides, see `resolve_creation_branch`.
    branchUuid = serializers.UUIDField(required=False, allow_null=True)


class SchoolStudentEnrollmentCreatedSerializer(serializers.Serializer):
    """The one field the panel needs to open the card it has just created."""

    uuid = serializers.UUIDField()


class SchoolStudentInvitationResponseSerializer(serializers.Serializer):
    """A confirmation, and in development the link that was e-mailed.

    The debug field is optional rather than absent, the schema describing what a client may receive.
    """

    detail = serializers.CharField()
    debugInvitationUrl = serializers.CharField(required=False)
