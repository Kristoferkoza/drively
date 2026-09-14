from datetime import date

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ...models import CourseDocument, CourseDocumentAttachment, CourseDocumentType
from ...presenters.users import get_user_display_name
from ...services.readiness import get_course_document_meta, get_required_course_document_types


class CourseDocumentAttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    originalFilename = serializers.CharField(source="original_filename")
    contentType = serializers.CharField(source="content_type", allow_blank=True)
    uploadedByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = CourseDocumentAttachment
        fields = (
            "uuid",
            "url",
            "originalFilename",
            "contentType",
            "size",
            "uploadedByName",
            "createdAt",
        )

    def get_url(self, attachment) -> str:
        """The authorised address of this file, never the storage path.

        The endpoint that checks a permission before streaming, picked by who is asking, and relative so each client resolves it the way it resolves every other path.
        """

        if not attachment.file:
            return ""
        request = self.context.get("request")
        document = self.context.get("document")
        if request is None or document is None:
            return ""

        enrollment = document.enrollment
        if enrollment.user_id == request.user.id:
            path = (
                f"/api/v1/schools/my-courses/{enrollment.uuid}"
                f"/documents/{document.uuid}/attachments/{attachment.uuid}/"
            )
        else:
            path = (
                f"/api/v1/schools/memberships/{enrollment.school.slug}"
                f"/documents/{document.uuid}/attachments/{attachment.uuid}/"
            )
        return path

    def get_uploadedByName(self, attachment) -> str:
        if attachment.uploaded_by_id is None:
            return ""
        return get_user_display_name(attachment.uploaded_by)


class CourseDocumentSerializer(serializers.ModelSerializer):
    typeLabel = serializers.SerializerMethodField()
    typeDescription = serializers.SerializerMethodField()
    documentNumber = serializers.CharField(source="document_number", allow_blank=True)
    verifiedAt = serializers.DateTimeField(source="verified_at", allow_null=True)
    verifiedByName = serializers.SerializerMethodField()
    required = serializers.SerializerMethodField()
    attachments = serializers.SerializerMethodField()
    latestAttachment = serializers.SerializerMethodField()
    # The instructor and vehicle expiry mechanism, so far for the medical
    # certificate alone: None for every other type, never a fabricated date.
    validUntil = serializers.SerializerMethodField()

    class Meta:
        model = CourseDocument
        fields = (
            "uuid",
            "type",
            "typeLabel",
            "typeDescription",
            "status",
            "required",
            "documentNumber",
            "note",
            "verifiedAt",
            "verifiedByName",
            "attachments",
            "latestAttachment",
            "validUntil",
        )

    def get_typeLabel(self, document) -> str:
        return get_course_document_meta(document.type)["label"]

    def get_typeDescription(self, document) -> str:
        return get_course_document_meta(document.type)["description"]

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

    @extend_schema_field(CourseDocumentAttachmentSerializer(many=True))
    def get_attachments(self, document):
        attachments = getattr(document, "prefetched_attachments", None)
        if attachments is None:
            attachments = document.attachments.select_related("uploaded_by")
        return CourseDocumentAttachmentSerializer(
            attachments,
            many=True,
            context={**self.context, "document": document},
        ).data

    def get_validUntil(self, document) -> date | None:
        if document.type != CourseDocumentType.MEDICAL_CERTIFICATE:
            return None
        requirement_status = getattr(document.enrollment, "requirement_status", None)
        if requirement_status is None:
            return None
        return requirement_status.medical_certificate_valid_until

    @extend_schema_field(CourseDocumentAttachmentSerializer(allow_null=True))
    def get_latestAttachment(self, document):
        attachments = getattr(document, "prefetched_attachments", None)
        if attachments is not None:
            latest_attachment = attachments[0] if attachments else None
        else:
            latest_attachment = document.attachments.select_related("uploaded_by").first()
        if latest_attachment is None:
            return None
        return CourseDocumentAttachmentSerializer(
            latest_attachment,
            context={**self.context, "document": document},
        ).data


class SchoolCourseDocumentSerializer(CourseDocumentSerializer):
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)

    class Meta(CourseDocumentSerializer.Meta):
        fields = CourseDocumentSerializer.Meta.fields + (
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
    needsCorrectionCount = serializers.IntegerField(min_value=0)
    acceptedCount = serializers.IntegerField(min_value=0)
