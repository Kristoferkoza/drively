from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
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
                "Profil Kandydata na Kierowcę identyfikuje kursanta w urzędzie, "
                "OSK i WORD."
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
                "Wymagane dla kategorii zawodowych i ciężkich wskazanych "
                "w katalogu prawa jazdy."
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
        document_number = requirement_status.pkk_number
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


def get_course_documents_for_enrollment(enrollment):
    required_types = get_required_course_document_types(enrollment)
    required_order = {
        document_type: index for index, document_type in enumerate(required_types)
    }
    fallback_order = len(required_order)
    documents = list(
        CourseDocument.objects.filter(enrollment=enrollment)
        .select_related("verified_by", "enrollment", "enrollment__user")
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
        document.type: document
        for document in CourseDocument.objects.filter(enrollment=enrollment)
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
    if pkk_document is not None:
        requirement_status.pkk_number = pkk_document.document_number
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "pkk_completed",
            "medical_certificate_completed",
            "guardian_consent_completed",
            "psychological_certificate_completed",
            "pkk_number",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


def sync_readiness_from_document(document, *, updated_by=None):
    reviewer = updated_by if updated_by is not None else document.verified_by
    return sync_readiness_from_documents(document.enrollment, updated_by=reviewer)
