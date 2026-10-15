"""The printable certificate of completed training, the only form art. 27 recognises.

The layout follows what the statute requires the sheet to state rather than a scanned template, so it carries a working-layout version and never claims compliance with an official one. Only an issued certificate produces a document, printed from what issuing froze.
"""

from rest_framework.exceptions import NotFound

from ..models import TrainingCompletionCertificate
from ..selectors.theory import theory_source_label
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
        raise NotFound(
            "Zaświadczenie dla tego kursu nie zostało jeszcze wydane.",
            code="certificate_not_issued",
        )

    details = certificate.issued_details
    snapshot = certificate.requirements_snapshot or {}

    template = get_template(COMPLETION_CERTIFICATE)
    payload = {
        "number": certificate.number,
        "issuedAt": certificate.issued_at,
        "issuedByName": details["issuedByName"],
        "template": describe_template(template),
        "templateVersion": template.version_label,
        "legalBasis": LEGAL_BASIS,
        "school": details["school"],
        "student": details["student"],
        "training": {
            # A course still open at issue has no closing date to state, and says so.
            **details["training"],
            "theoryHours": snapshot.get("theoryDone", ""),
            "firstAidHours": snapshot.get("firstAidDone", ""),
            "practiceHours": snapshot.get("practiceDone", ""),
            "theoryAttendancePercent": snapshot.get("theoryAttendancePercent", 0),
            # Read off the frozen class count, so a certificate issued before
            # the label existed still names its source.
            "theorySourceLabel": theory_source_label(snapshot.get("theoryClassesHeld", 0)),
        },
    }

    assert_required_fields(template, payload)
    return payload
