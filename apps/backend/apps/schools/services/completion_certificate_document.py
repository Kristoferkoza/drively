"""The printable certificate of completed training (L26-DOC-07 slice 2/2).

Slice 1/2 built the statutory gate and the issuing record. This is the sheet the
school actually hands over. Art. 27 allows the course records to be kept
electronically **except** the certificate, so the printed document is not a
convenience here — it is the only form the law recognises.

The layout is derived from what the statute and the training regulation require
the certificate to state, not from a scanned template: the copy the owner
obtained is an image without a text layer, and inventing column positions from a
guess is exactly what the backlog note warned against. The document therefore
carries an explicit working-layout version and **never claims compliance with an
official template** — the same stance as L26-DOC-03 and L26-TEO-03.

Only an issued certificate produces a document. A sheet printed before the
school signed anything would be a certificate in every way that matters to
whoever receives it.
"""

from rest_framework.exceptions import NotFound

from ..models import TrainingCompletionCertificate
from ..presenters.users import get_user_display_name
from .document_templates import (
    COMPLETION_CERTIFICATE,
    assert_required_fields,
    describe_template,
    get_template,
)

LEGAL_BASIS = (
    "art. 27 ust. 4-5 ustawy z dnia 5 stycznia 2011 r. o kierujących pojazdami "
    "(t.j. Dz.U. 2025 poz. 1226)"
)


def build_completion_certificate_document(enrollment) -> dict:
    certificate = TrainingCompletionCertificate.objects.filter(enrollment=enrollment).first()
    if certificate is None:
        raise NotFound("Zaświadczenie dla tego kursu nie zostało jeszcze wydane.")

    student = enrollment.user
    school = enrollment.school
    issuer = certificate.issued_by
    snapshot = certificate.requirements_snapshot or {}

    template = get_template(COMPLETION_CERTIFICATE)
    payload = {
        "number": certificate.number,
        "issuedAt": certificate.issued_at,
        "issuedByName": (get_user_display_name(issuer) if issuer else ""),
        "template": describe_template(template),
        "templateVersion": template.version_label,
        "legalBasis": LEGAL_BASIS,
        "school": {
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "registryNumber": school.registry_number,
        },
        "student": {
            "fullName": get_user_display_name(student),
            "birthDate": student.birth_date,
        },
        "training": {
            "category": enrollment.category,
            "courseLabel": enrollment.course_label,
            "startedAt": enrollment.started_at,
            # The certificate states what the training amounted to. A closed
            # course reports the hours snapshotted at closing (L26-KUR-03); an
            # open one has no closing date to state, and says so.
            "closedAt": enrollment.closed_at,
            "theoryHours": snapshot.get("theoryDone", ""),
            "practiceHours": snapshot.get("practiceDone", ""),
            "theoryAttendancePercent": snapshot.get("theoryAttendancePercent", 0),
        },
    }

    assert_required_fields(template, payload)
    return payload
