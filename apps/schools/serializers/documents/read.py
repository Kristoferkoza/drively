from ...presenters.users import get_user_display_name
from ..common import (
    CourseDocument,
    CourseDocumentAttachment,
    get_course_document_meta,
    get_required_course_document_types,
    serializers,
)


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
