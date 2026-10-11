from datetime import date

from rest_framework import serializers

from ...models import CourseDocument, CourseDocumentType
from ...presenters.users import get_user_display_name
from ...services.readiness import (
    DOCUMENT_STATE_BY_STATUS,
    get_course_document_meta,
    get_required_course_document_types,
)


class CourseDocumentSerializer(serializers.ModelSerializer):
    typeLabel = serializers.SerializerMethodField()
    typeDescription = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    documentNumber = serializers.CharField(source="document_number", allow_blank=True)
    verifiedAt = serializers.DateTimeField(source="verified_at", allow_null=True)
    verifiedByName = serializers.SerializerMethodField()
    required = serializers.SerializerMethodField()  # type: ignore[assignment]
    # When the office last moved this row. For paperwork it has recorded but not
    # yet judged, that is when it arrived, which is what the learner's waiting
    # view counts from.
    updatedAt = serializers.DateTimeField(source="updated_at")
    # The instructor and vehicle expiry mechanism, so far for the medical
    # certificate alone: None for every other type, never a fabricated date.
    validUntil = serializers.SerializerMethodField()

    class Meta:
        model = CourseDocument
        fields: tuple[str, ...] = (
            "uuid",
            "type",
            "typeLabel",
            "typeDescription",
            "status",
            "state",
            "required",
            "documentNumber",
            "note",
            "verifiedAt",
            "verifiedByName",
            "updatedAt",
            "validUntil",
        )

    def get_typeLabel(self, document) -> str:
        return get_course_document_meta(document.type)["label"]

    def get_typeDescription(self, document) -> str:
        return get_course_document_meta(document.type)["description"]

    def get_state(self, document) -> str:
        return DOCUMENT_STATE_BY_STATUS[document.status]

    def get_verifiedByName(self, document) -> str:
        if document.verified_by_id is None:
            return ""
        return get_user_display_name(document.verified_by)

    def get_required(self, document) -> bool:
        required_types = self.context.get("required_document_types")
        if required_types is None:
            required_types_by_enrollment = self.context.get(
                "required_types_by_enrollment",
                {},
            )
            required_types = required_types_by_enrollment.get(document.enrollment_id)
        if required_types is None:
            required_types = get_required_course_document_types(document.enrollment)
        return document.type in required_types

    def get_validUntil(self, document) -> date | None:
        if document.type != CourseDocumentType.MEDICAL_CERTIFICATE:
            return None
        requirement_status = getattr(document.enrollment, "requirement_status", None)
        if requirement_status is None:
            return None
        return requirement_status.medical_certificate_valid_until


class SchoolCourseDocumentSerializer(CourseDocumentSerializer):
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)

    class Meta(CourseDocumentSerializer.Meta):
        fields = (
            *CourseDocumentSerializer.Meta.fields,
            "studentName",
            "studentEmail",
            "enrollmentUuid",
            "category",
            "courseLabel",
        )

    def get_studentName(self, document) -> str:
        return get_user_display_name(document.enrollment.user)


class SchoolCourseDocumentListResponseSerializer(serializers.Serializer):
    items = SchoolCourseDocumentSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    missingCount = serializers.IntegerField(min_value=0)
    # Delivered, waiting on the school: received or under review.
    toReviewCount = serializers.IntegerField(min_value=0)
    needsCorrectionCount = serializers.IntegerField(min_value=0)
    acceptedCount = serializers.IntegerField(min_value=0)
