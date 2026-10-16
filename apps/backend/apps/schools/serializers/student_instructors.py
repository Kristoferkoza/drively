from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField

from ..models import (
    CourseDocumentStatus,
    InstructorAssignmentProposalReason,
    SchoolStaffMembershipStatus,
)
from ..presenters.users import format_person_with_role, get_user_display_name
from ..selectors.student_instructor_queue import active_instructor_proposal_q
from ..selectors.student_wait_estimates import (
    build_school_student_wait_estimate,
    get_enrollment_waiting_days,
)
from ..services.readiness import get_required_course_document_types
from .instructor_proposals import (
    get_membership_display_name,
)
from .students import SchoolStudentListItemSerializer, SchoolStudentWaitEstimateSerializer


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
        fields = (
            *SchoolStudentListItemSerializer.Meta.fields,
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
            return f"Oczekuje na przypisanie, {format_person_with_role('wskazany instruktor', preferred_name)}"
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
                active_instructor_proposal_q(),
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
    isViewer = serializers.BooleanField()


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
    expiresAt = BoundedDateTimeField(required=False, allow_null=True)


class SchoolStudentInstructorProposalCancelSerializer(serializers.Serializer):
    note = serializers.CharField(required=False, allow_blank=True, max_length=1200)
