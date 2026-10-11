from django.db.models import Count, Q

from apps.common.search import filter_by_words

from ..models import CourseDocument, TrainingCompletionCertificate
from ..services.readiness.documents import DOCUMENT_STATE_BY_STATUS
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
        .order_by("enrollment__user__last_name", "enrollment__user__first_name", "type")
    )


def statuses_in_document_state(state):
    """The statuses one of the four read states covers, from the mapping the rows show."""
    return [status for status, mapped in DOCUMENT_STATE_BY_STATUS.items() if mapped == state]


def apply_school_document_filters(queryset, params):
    queryset = filter_by_words(
        queryset,
        params.get("search"),
        (
            "enrollment__user__first_name",
            "enrollment__user__last_name",
            "enrollment__user__email",
            "enrollment__course_label",
            "document_number",
        ),
    )

    category = params.get("category")
    if category:
        queryset = queryset.filter(enrollment__category=category)

    document_type = params.get("type")
    if document_type:
        queryset = queryset.filter(type=document_type)

    document_status = params.get("status")
    if document_status:
        queryset = queryset.filter(status=document_status)

    # One of the four states the tiles count, each covering one or two statuses.
    state = (params.get("state") or "").strip().upper()
    if state in DOCUMENT_STATE_BY_STATUS.values():
        queryset = queryset.filter(status__in=statuses_in_document_state(state))

    return queryset


def get_document_counts(queryset):
    """The list's headline numbers in one round trip, one per read state, so they add up to the total.

    Separate counts each re-ran the scope subquery and the joins.
    """

    def in_state(state):
        return Count("id", filter=Q(status__in=statuses_in_document_state(state)))

    return queryset.aggregate(
        total=Count("id"),
        missing=in_state("MISSING"),
        to_review=in_state("DELIVERED"),
        needs_correction=in_state("NEEDS_CORRECTION"),
        accepted=in_state("ACCEPTED"),
    )


def get_enrollment_completion_certificate(enrollment):
    """The certificate issued for one course, or nothing when none was."""

    return TrainingCompletionCertificate.objects.filter(enrollment=enrollment).first()


def _course_document_detail_queryset():
    """One document with everything its response prints, locked for the write about to change it.

    The lock is on the document row alone (``of=("self",)``), so a second write waits for this one instead of racing it into a stale status.
    """

    return CourseDocument.objects.select_for_update(of=("self",)).select_related(
        "enrollment",
        "enrollment__user",
        "enrollment__course_offer",
        "enrollment__course_offer__category",
    )


def lock_scoped_course_document(membership):
    """A document of one of the membership's students, locked for an office write."""

    return _course_document_detail_queryset().filter(
        enrollment__in=get_scoped_enrollment_ids(membership)
    )


def get_scoped_course_documents(membership):
    """The membership's reach over documents, without the joins a listing needs."""

    return CourseDocument.objects.filter(enrollment__in=get_scoped_enrollment_ids(membership))


def get_enrollment_course_documents(enrollment):
    """The documents of one course, as the learner's own view reaches them."""

    return CourseDocument.objects.filter(enrollment=enrollment)


def get_student_card_documents():
    """The documents a student card lists, in the order the card groups them."""

    return CourseDocument.objects.select_related("verified_by").order_by("type", "id")
