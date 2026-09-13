from collections import defaultdict

from ..models import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseEnrollment,
    CourseRequirementStatus,
)
from .readiness import get_required_course_document_types_for, sync_readiness_from_document
from .readiness.documents import get_initial_document_defaults


def _existing_requirement_status(enrollment):
    # A reverse one-to-one joined by select_related raises on a missing row
    # instead of answering None.
    try:
        return enrollment.requirement_status
    except CourseRequirementStatus.DoesNotExist:
        return None


def ensure_school_course_documents(school):
    """Create the placeholder rows every enrollment of the school should have.

    For the paths that create courses in bulk; the documents list used to call it per request, which is how a read came to write and to walk a whole school doing it.
    """
    enrollments = list(
        CourseEnrollment.objects.filter(school=school).select_related(
            "user",
            "course_offer",
            "course_offer__category",
            "requirement_status",
            # The PKK placeholder of a course whose PKK is already recorded
            # copies the number off the profile.
            "requirement_status__candidate_profile",
        )
    )
    # Only the pairs matter here, not the document rows themselves.
    existing_types = defaultdict(set)
    for enrollment_id, document_type in CourseDocument.objects.filter(
        enrollment__school=school
    ).values_list("enrollment_id", "type"):
        existing_types[enrollment_id].add(document_type)

    statuses = {}
    new_statuses = []
    for enrollment in enrollments:
        status = _existing_requirement_status(enrollment)
        if status is None:
            status = CourseRequirementStatus(enrollment=enrollment)
            new_statuses.append(status)
        statuses[enrollment.pk] = status
    if new_statuses:
        # Two requests backfilling the same school at once race on the unique
        # constraints; the loser's rows already exist, and the placeholder's
        # initial status reads only the defaults a fresh row carries anyway.
        CourseRequirementStatus.objects.bulk_create(new_statuses, ignore_conflicts=True)

    missing = []
    required_types = get_required_course_document_types_for(enrollments)
    for enrollment in enrollments:
        for document_type in required_types[enrollment.pk]:
            if document_type in existing_types[enrollment.pk]:
                continue
            missing.append(
                CourseDocument(
                    enrollment=enrollment,
                    type=document_type,
                    **get_initial_document_defaults(document_type, statuses[enrollment.pk]),
                )
            )
    if missing:
        CourseDocument.objects.bulk_create(missing, ignore_conflicts=True)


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

    Through the ORM, because the ``post_delete`` receiver unlinks the file, and without touching the status: removing a misfiled scan is not a verdict on the document.
    """
    attachment.delete()
