from pathlib import Path

from .common import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    get_course_document_meta,
    get_required_course_document_types,
    get_user_display_name,
    serializers,
    timezone,
)
from ..services.documents import attach_course_document_file
from ..services.readiness import sync_readiness_from_document

MAX_DOCUMENT_UPLOAD_SIZE = 10 * 1024 * 1024
ALLOWED_DOCUMENT_UPLOAD_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_DOCUMENT_UPLOAD_CONTENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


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

    def get_url(self, attachment):
        if not attachment.file:
            return ""
        request = self.context.get("request")
        if request is not None:
            return request.build_absolute_uri(attachment.file.url)
        return attachment.file.url

    def get_uploadedByName(self, attachment):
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
        )

    def get_typeLabel(self, document):
        return get_course_document_meta(document.type)["label"]

    def get_typeDescription(self, document):
        return get_course_document_meta(document.type)["description"]

    def get_verifiedByName(self, document):
        if document.verified_by_id is None:
            return ""
        return get_user_display_name(document.verified_by)

    def get_required(self, document):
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

    def get_attachments(self, document):
        attachments = getattr(document, "prefetched_attachments", None)
        if attachments is None:
            attachments = document.attachments.select_related("uploaded_by")
        return CourseDocumentAttachmentSerializer(
            attachments,
            many=True,
            context=self.context,
        ).data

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
            context=self.context,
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

    def get_studentName(self, document):
        return get_user_display_name(document.enrollment.user)


class SchoolCourseDocumentListResponseSerializer(serializers.Serializer):
    items = SchoolCourseDocumentSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    missingCount = serializers.IntegerField(min_value=0)
    needsCorrectionCount = serializers.IntegerField(min_value=0)
    acceptedCount = serializers.IntegerField(min_value=0)


class CourseDocumentUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=CourseDocumentStatus.values)
    documentNumber = serializers.CharField(required=False, allow_blank=True, max_length=64)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def update(self, instance, validated_data):
        new_status = validated_data.get("status", instance.status)
        instance.status = new_status
        if "documentNumber" in validated_data:
            instance.document_number = validated_data["documentNumber"].strip()
        if "note" in validated_data:
            instance.note = validated_data["note"].strip()

        reviewer = self.context["request"].user
        if new_status in (
            CourseDocumentStatus.ACCEPTED,
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        ):
            instance.verified_by = reviewer
            instance.verified_at = timezone.now()
        else:
            instance.verified_by = None
            instance.verified_at = None

        instance.save(
            update_fields=[
                "status",
                "document_number",
                "note",
                "verified_by",
                "verified_at",
                "updated_at",
            ]
        )
        sync_readiness_from_document(instance, updated_by=reviewer)
        return instance


class CourseDocumentUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def validate_file(self, uploaded_file):
        suffix = Path(uploaded_file.name).suffix.lower()
        if suffix not in ALLOWED_DOCUMENT_UPLOAD_EXTENSIONS:
            raise serializers.ValidationError(
                "Obsługiwane formaty plików to PDF, JPG, PNG i WEBP."
            )

        content_type = getattr(uploaded_file, "content_type", "")
        if content_type and content_type not in ALLOWED_DOCUMENT_UPLOAD_CONTENT_TYPES:
            raise serializers.ValidationError(
                "Nieobsługiwany typ MIME przesłanego pliku."
            )

        if uploaded_file.size > MAX_DOCUMENT_UPLOAD_SIZE:
            raise serializers.ValidationError("Plik dokumentu może mieć maksymalnie 10 MB.")

        return uploaded_file

    def save(self, *, document, uploaded_by):
        return attach_course_document_file(
            document=document,
            uploaded_file=self.validated_data["file"],
            uploaded_by=uploaded_by,
            note=self.validated_data.get("note", ""),
        )
