from ..models import CourseDocumentAttachment, CourseDocumentStatus, CourseEnrollment
from .readiness import sync_readiness_from_document, sync_required_course_documents


def ensure_school_course_documents(school):
    enrollments = (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "course_offer", "course_offer__category")
        .prefetch_related("documents")
    )
    for enrollment in enrollments:
        sync_required_course_documents(enrollment)


def attach_course_document_file(*, document, uploaded_file, uploaded_by, note=""):
    attachment = CourseDocumentAttachment.objects.create(
        document=document,
        uploaded_by=uploaded_by,
        file=uploaded_file,
        original_filename=uploaded_file.name[:255],
        content_type=getattr(uploaded_file, "content_type", "")[:120],
        size=uploaded_file.size,
    )

    update_fields = ["status", "verified_by", "verified_at", "updated_at"]
    document.status = CourseDocumentStatus.PENDING
    document.verified_by = None
    document.verified_at = None
    if note:
        document.note = note.strip()
        update_fields.append("note")
    document.save(update_fields=update_fields)
    sync_readiness_from_document(document, updated_by=uploaded_by)

    return attachment
