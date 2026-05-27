from django.db.models import Prefetch, Q

from ..models import CourseDocument, CourseDocumentAttachment, CourseDocumentStatus
from ..services.documents import ensure_school_course_documents


def get_school_course_document_queryset(school):
    ensure_school_course_documents(school)
    return (
        CourseDocument.objects.filter(enrollment__school=school)
        .select_related(
            "verified_by",
            "enrollment",
            "enrollment__user",
            "enrollment__school",
            "enrollment__course_offer",
            "enrollment__course_offer__category",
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
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
            | Q(enrollment__course_label__icontains=search)
            | Q(document_number__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(enrollment__category=category)

    document_type = request.query_params.get("type") or request.query_params.get("typ")
    if document_type:
        queryset = queryset.filter(type=document_type)

    document_status = request.query_params.get("status")
    if document_status:
        queryset = queryset.filter(status=document_status)

    return queryset


def get_document_counts(queryset):
    missing_count = queryset.filter(status=CourseDocumentStatus.MISSING).count()
    needs_correction_count = queryset.filter(
        status__in=(
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        )
    ).count()
    accepted_count = queryset.filter(status=CourseDocumentStatus.ACCEPTED).count()
    return missing_count, needs_correction_count, accepted_count
