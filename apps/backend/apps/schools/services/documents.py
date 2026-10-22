from collections import defaultdict

from django.utils import timezone

from ..models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseEnrollment,
    CourseRequirementStatus,
)
from .readiness import get_required_course_document_types_for, sync_readiness_from_document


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
        )
    )
    # Only the pairs matter here, not the document rows themselves.
    existing_types = defaultdict(set)
    for enrollment_id, document_type in CourseDocument.objects.filter(
        enrollment__school=school
    ).values_list("enrollment_id", "type"):
        existing_types[enrollment_id].add(document_type)

    new_statuses = [
        CourseRequirementStatus(enrollment=enrollment)
        for enrollment in enrollments
        if _existing_requirement_status(enrollment) is None
    ]
    if new_statuses:
        # Two requests backfilling the same school at once race on the unique
        # constraints, and the loser's rows already exist.
        CourseRequirementStatus.objects.bulk_create(new_statuses, ignore_conflicts=True)

    missing = []
    required_types = get_required_course_document_types_for(enrollments)
    for enrollment in enrollments:
        for document_type in required_types[enrollment.pk]:
            if document_type in existing_types[enrollment.pk]:
                continue
            missing.append(CourseDocument(enrollment=enrollment, type=document_type))
    if missing:
        CourseDocument.objects.bulk_create(missing, ignore_conflicts=True)


def update_course_document(document, data, *, reviewer):
    document.status = data.get("status", document.status)
    if "documentNumber" in data:
        document.document_number = data["documentNumber"].strip()
    if "note" in data:
        document.note = data["note"].strip()

    if document.status in (
        CourseDocumentStatus.ACCEPTED,
        CourseDocumentStatus.NEEDS_CORRECTION,
        CourseDocumentStatus.REJECTED,
    ):
        document.verified_by = reviewer
        document.verified_at = timezone.now()
    else:
        document.verified_by = None
        document.verified_at = None

    document.save(
        update_fields=[
            "status",
            "document_number",
            "note",
            "verified_by",
            "verified_at",
            "updated_at",
        ]
    )
    sync_readiness_from_document(document, updated_by=reviewer)
    return document
