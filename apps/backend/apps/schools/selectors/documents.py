from django.db.models import Count, Prefetch, Q

from ..models import CourseDocument, CourseDocumentAttachment, CourseDocumentStatus
from .students import get_scoped_enrollment_ids


def get_school_course_document_queryset(membership):
    """Course documents of the school, narrowed to the membership's students.

    Takes a membership, not a school, for the reason L26-KUR-01 gave the
    roster: ``documents:view`` sits in the instructor preset, so the school-only
    signature let an instructor page through every student's name, document
    number and status, the same data the roster had just stopped serving them.

    Reads only. Until QA-49 this backfilled the placeholder rows first, so
    every request walked every course of the school to write what the creating
    path should have written; the four paths that create a course now create
    them (``services/documents.py``).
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
            # QA-WEB-031: CourseDocumentSerializer.get_validUntil reads this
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
    """The list's four headline numbers in one round trip (QA-35).

    Four separate counts each re-ran the scope subquery and the joins; one
    aggregate with filtered counts reads the rows once.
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
