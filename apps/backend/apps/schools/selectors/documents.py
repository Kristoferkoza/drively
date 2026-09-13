from django.db.models import Count, Prefetch, Q

from ..models import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    TrainingCompletionCertificate,
)
from .students import get_scoped_enrollment_ids


def get_school_course_document_queryset(membership):
    """Course documents of the school, narrowed to the membership's students.

    A membership rather than a school, because ``documents:view`` sits in the instructor preset, and it reads only: the placeholder rows are written by the paths that create a course.
    """
    return (
        CourseDocument.objects.filter(enrollment__in=get_scoped_enrollment_ids(membership))
        .select_related(
            "verified_by",
            "enrollment",
            "enrollment__user",
            "enrollment__school",
            "enrollment__course_offer",
            "enrollment__course_offer__category",
            # CourseDocumentSerializer.get_validUntil reads this
            # for every row; joining it here keeps a page of the list at one
            # query instead of one extra per document.
            "enrollment__requirement_status",
        )
        .prefetch_related(
            Prefetch(
                "attachments",
                queryset=CourseDocumentAttachment.objects.select_related("uploaded_by"),
                to_attr="prefetched_attachments",
            )
        )
        .order_by("enrollment__user__last_name", "enrollment__user__first_name", "type")
    )


def apply_school_document_filters(queryset, request):
    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
            | Q(enrollment__course_label__icontains=search)
            | Q(document_number__icontains=search)
        )

    category = request.query_params.get("category")
    if category:
        queryset = queryset.filter(enrollment__category=category)

    document_type = request.query_params.get("type")
    if document_type:
        queryset = queryset.filter(type=document_type)

    document_status = request.query_params.get("status")
    if document_status:
        queryset = queryset.filter(status=document_status)

    return queryset


def get_document_counts(queryset):
    """The list's four headline numbers in one round trip.

    Four separate counts each re-ran the scope subquery and the joins.
    """
    return queryset.aggregate(
        total=Count("id"),
        missing=Count("id", filter=Q(status=CourseDocumentStatus.MISSING)),
        needs_correction=Count(
            "id",
            filter=Q(
                status__in=(
                    CourseDocumentStatus.NEEDS_CORRECTION,
                    CourseDocumentStatus.REJECTED,
                )
            ),
        ),
        accepted=Count("id", filter=Q(status=CourseDocumentStatus.ACCEPTED)),
    )


def get_enrollment_completion_certificate(enrollment):
    """The certificate issued for one course, or nothing when none was."""

    return TrainingCompletionCertificate.objects.filter(enrollment=enrollment).first()


def _course_document_detail_queryset():
    """One document with everything its response prints, locked for the write about to change it.

    The lock is on the document row alone (``of=("self",)``), so a second upload waits for this one instead of racing it into a stale status.
    """

    return (
        CourseDocument.objects.select_for_update(of=("self",))
        .select_related(
            "enrollment",
            "enrollment__user",
            "enrollment__course_offer",
            "enrollment__course_offer__category",
        )
        .prefetch_related("attachments__uploaded_by")
    )


def lock_scoped_course_document(membership):
    """A document of one of the membership's students, locked for an office write."""

    return _course_document_detail_queryset().filter(
        enrollment__in=get_scoped_enrollment_ids(membership)
    )


def lock_enrollment_course_document(enrollment):
    """A document of one course, locked for a write the learner themselves makes."""

    return _course_document_detail_queryset().filter(enrollment=enrollment)


def get_scoped_course_documents(membership):
    """The membership's reach over documents, without the joins a listing needs.

    A download reads one row and streams a file, so the detail query's prefetches would be paid for nothing.
    """

    return CourseDocument.objects.filter(enrollment__in=get_scoped_enrollment_ids(membership))


def get_enrollment_course_documents(enrollment):
    """The documents of one course, as the learner's own view reaches them."""

    return CourseDocument.objects.filter(enrollment=enrollment)


def get_course_document_attachments(document):
    """The scans stored under one document."""

    return CourseDocumentAttachment.objects.filter(document=document)


def get_student_card_documents():
    """The documents a student card lists, in the order the card groups them."""

    return CourseDocument.objects.select_related("verified_by").order_by("type", "id")
