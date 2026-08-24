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


def remove_course_document_attachment(*, attachment):
    """Delete one attachment a member of staff put on the wrong document.

    Takes the attachment alone, not the document it hangs off: the caller has
    already resolved and scoped both (school, capability, the pairing between
    the two uuids in the URL), so a second identity check here would only
    repeat that decision in a form nothing enforces.

    Deletes through the ORM, not the queryset, because the ``post_delete``
    receiver in ``apps.schools.signals`` is what actually unlinks the stored
    file from disk; a raw queryset delete would skip it and leave the scan
    behind with nothing pointing at it.

    Does not touch ``document.status``: a document can be "Otrzymany" from
    paperwork handed in on paper with nothing ever uploaded, so status is a
    call the school makes on its own, independent of which files happen to be
    attached. Removing a misfiled scan is not, by itself, a verdict on the
    document.
    """
    attachment.delete()
