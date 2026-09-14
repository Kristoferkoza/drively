from pathlib import Path

from django.utils import timezone
from rest_framework import serializers

from ...models import CourseDocumentStatus
from ...services.documents import attach_course_document_file
from ...services.readiness import sync_readiness_from_document

MAX_DOCUMENT_UPLOAD_SIZE = 10 * 1024 * 1024
ALLOWED_DOCUMENT_UPLOAD_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_DOCUMENT_UPLOAD_CONTENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}
# The extension and the browser-sent MIME type are both spoofable, so the
# leading magic signature has to match an allowed format: that is what blocks
# an executable renamed to `.pdf`.
_DOCUMENT_MAGIC_SIGNATURES = (
    (b"%PDF-", "application/pdf"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
)


def detect_document_content_type(header: bytes) -> str | None:
    """Return the true content type from a file's leading bytes, or ``None`` if
    it is not one of the allowed document formats."""
    for signature, content_type in _DOCUMENT_MAGIC_SIGNATURES:
        if header.startswith(signature):
            return content_type
    # WEBP is a RIFF container: 'RIFF' at byte 0 and 'WEBP' at byte 8.
    if header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "image/webp"
    return None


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
                "Obsługiwane formaty plików to PDF, JPG, PNG i WEBP.",
                code="file_format_unsupported",
            )

        content_type = getattr(uploaded_file, "content_type", "") or ""
        if content_type not in ALLOWED_DOCUMENT_UPLOAD_CONTENT_TYPES:
            raise serializers.ValidationError(
                "Nieobsługiwany typ MIME przesłanego pliku.", code="file_mime_unsupported"
            )

        if uploaded_file.size > MAX_DOCUMENT_UPLOAD_SIZE:
            raise serializers.ValidationError(
                "Plik dokumentu może mieć maksymalnie 10 MB.", code="file_too_large"
            )

        header = uploaded_file.read(12)
        uploaded_file.seek(0)
        if detect_document_content_type(header) is None:
            raise serializers.ValidationError(
                "Zawartość pliku nie odpowiada obsługiwanemu formatowi (PDF, JPG, PNG, WEBP).",
                code="file_content_mismatch",
            )

        return uploaded_file

    def save(self, *, document, uploaded_by):
        return attach_course_document_file(
            document=document,
            uploaded_file=self.validated_data["file"],
            uploaded_by=uploaded_by,
            note=self.validated_data.get("note", ""),
        )
