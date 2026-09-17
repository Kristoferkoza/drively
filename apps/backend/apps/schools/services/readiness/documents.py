from apps.common.db_scope import set_current_user
from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseEnrollmentStatus,
)
from apps.schools.services.candidate_profile import (
    assign_number,
    get_or_create_for_enrollment,
)

from .requirements import (
    get_or_create_requirement_status,
    get_required_course_document_types,
)


def get_course_document_meta(document_type):
    if document_type == CourseDocumentType.PKK:
        return {
            "label": "Numer PKK",
            "description": (
                "Profil Kandydata na Kierowcę identyfikuje kursanta w urzędzie, OSK i WORD."
            ),
        }
    if document_type == CourseDocumentType.MEDICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie lekarskie",
            "description": (
                "Potwierdzenie braku przeciwwskazań zdrowotnych do kierowania pojazdem."
            ),
        }
    if document_type == CourseDocumentType.GUARDIAN_CONSENT:
        return {
            "label": "Zgoda rodzica lub opiekuna",
            "description": "Wymagana dla kursantów niepełnoletnich.",
        }
    if document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie psychologiczne",
            "description": (
                "Wymagane dla kategorii zawodowych i ciężkich wskazanych w katalogu prawa jazdy."
            ),
        }
    return {
        "label": "Inny dokument",
        "description": "Dodatkowy dokument wymagany przez szkołę.",
    }


def is_document_accepted(document):
    return document is not None and document.status == CourseDocumentStatus.ACCEPTED


# The four states a learner and the office read. The six statuses stay for the
# office's own handling, where "received" and "under review" are different jobs.
DOCUMENT_STATE_BY_STATUS = {
    CourseDocumentStatus.MISSING: "MISSING",
    CourseDocumentStatus.RECEIVED: "DELIVERED",
    CourseDocumentStatus.PENDING: "DELIVERED",
    CourseDocumentStatus.NEEDS_CORRECTION: "NEEDS_CORRECTION",
    CourseDocumentStatus.REJECTED: "NEEDS_CORRECTION",
    CourseDocumentStatus.ACCEPTED: "ACCEPTED",
}


def sync_required_course_documents(enrollment):
    get_or_create_requirement_status(enrollment)
    for document_type in get_required_course_document_types(enrollment):
        CourseDocument.objects.get_or_create(enrollment=enrollment, type=document_type)

    return get_course_documents_for_enrollment(enrollment)


def sync_documents_after_birth_date_change(user):
    """Fill in the placeholders a learner's courses need once the birth date is known.

    Neither enrolment path asks for one, so the answer arrives later and the write that brings it is what creates the row; active courses only.
    """
    # The learner is not staff, so no membership set the school floor; without
    # this declaration the query answers nothing and the repair does none.
    set_current_user(user.pk)
    for enrollment in CourseEnrollment.objects.filter(
        user=user,
        status=CourseEnrollmentStatus.ACTIVE,
    ).select_related("user", "course_offer", "course_offer__category"):
        sync_required_course_documents(enrollment)


def get_course_documents_for_enrollment(enrollment):
    required_types = get_required_course_document_types(enrollment)
    required_order = {document_type: index for index, document_type in enumerate(required_types)}
    fallback_order = len(required_order)
    documents = list(
        CourseDocument.objects.filter(enrollment=enrollment)
        .select_related(
            "verified_by",
            "enrollment",
            "enrollment__user",
            "enrollment__requirement_status",
        )
        .order_by("type", "id")
    )
    return sorted(
        documents,
        key=lambda document: (
            required_order.get(document.type, fallback_order),
            document.type,
            document.id,
        ),
    )


def sync_readiness_from_documents(enrollment, *, updated_by):
    requirement_status = get_or_create_requirement_status(enrollment)
    pkk_document = CourseDocument.objects.filter(
        enrollment=enrollment, type=CourseDocumentType.PKK
    ).first()
    if pkk_document is not None and pkk_document.document_number:
        # The number read off the document belongs to the person's profile, so
        # it is recorded there and this course only keeps the link.
        profile = get_or_create_for_enrollment(requirement_status.enrollment)
        assign_number(
            profile,
            number=pkk_document.document_number,
            issued_at=profile.issued_at,
        )
        requirement_status.candidate_profile = profile
    requirement_status.updated_by = updated_by
    requirement_status.save(update_fields=["candidate_profile", "updated_by", "updated_at"])
    return requirement_status


def sync_readiness_from_document(document, *, updated_by=None):
    reviewer = updated_by if updated_by is not None else document.verified_by
    return sync_readiness_from_documents(document.enrollment, updated_by=reviewer)
