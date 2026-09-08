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
    read_for as read_profile_for,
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


def get_initial_document_defaults(document_type, requirement_status):
    status = CourseDocumentStatus.MISSING
    document_number = ""

    if document_type == CourseDocumentType.PKK and requirement_status.pkk_completed:
        status = CourseDocumentStatus.ACCEPTED
        profile = read_profile_for(requirement_status)
        document_number = profile.pkk_number if profile else ""
    elif (
        document_type == CourseDocumentType.MEDICAL_CERTIFICATE
        and requirement_status.medical_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.GUARDIAN_CONSENT
        and requirement_status.guardian_consent_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE
        and requirement_status.psychological_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED

    return {"status": status, "document_number": document_number}


def sync_required_course_documents(enrollment):
    requirement_status = get_or_create_requirement_status(enrollment)
    for document_type in get_required_course_document_types(enrollment):
        CourseDocument.objects.get_or_create(
            enrollment=enrollment,
            type=document_type,
            defaults=get_initial_document_defaults(document_type, requirement_status),
        )

    return get_course_documents_for_enrollment(enrollment)


def sync_documents_after_birth_date_change(user):
    """Fill in the placeholders a learner's courses need once their date of
    birth is known.

    Guardian consent follows the learner's age on the day training started, and
    nothing on the two paths that enroll somebody asks for a date of birth: the
    panel form has no such field and the roster file has no such column. So a
    course is routinely created before the answer exists, and the answer
    arrives later, when the learner fills in their own profile.

    Until QA-49 the documents list papered over this by backfilling on every
    read. It no longer writes, so the write that changes the answer is what
    creates the row. Active courses only: a finished course collects nothing
    more, and a document nobody will ever hand in is noise on the list.
    """
    # The learner is not staff, so no membership set the school floor. Their own
    # courses are readable under the user policy, which this declares; without
    # it the query answers with nothing at all and the repair silently does
    # none.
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
    documents_by_type = {
        document.type: document for document in CourseDocument.objects.filter(enrollment=enrollment)
    }
    pkk_document = documents_by_type.get(CourseDocumentType.PKK)

    requirement_status.pkk_completed = is_document_accepted(pkk_document)
    requirement_status.medical_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE)
    )
    requirement_status.guardian_consent_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT)
    )
    requirement_status.psychological_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE)
    )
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
    requirement_status.save(
        update_fields=[
            "pkk_completed",
            "medical_certificate_completed",
            "guardian_consent_completed",
            "psychological_certificate_completed",
            "candidate_profile",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


def sync_readiness_from_document(document, *, updated_by=None):
    reviewer = updated_by if updated_by is not None else document.verified_by
    return sync_readiness_from_documents(document.enrollment, updated_by=reviewer)
