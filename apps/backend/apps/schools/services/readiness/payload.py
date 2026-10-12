from decimal import Decimal

from apps.schools.models import CourseDocumentStatus, CourseDocumentType
from apps.schools.selectors.enrollment_state import has_completed_practice
from apps.schools.selectors.theory import (
    THEORY_ATTENDANCE_THRESHOLD,
    THEORY_COUNTER_SOURCE_SENTENCE,
    get_theory_attendance_summary,
    measured_theory_hours,
    theory_attendance_ratio,
)

from .documents import (
    get_course_document_meta,
    get_course_documents_for_enrollment,
    is_document_accepted,
)
from .requirements import (
    get_required_course_document_types,
    get_requirement_status,
)


def format_hours_pl(value) -> str:
    """Hours as a Polish reader writes them: "12", "12,5", never "12.00".

    A raw Decimal put an English decimal point into Polish copy, with two zeros nobody reads.
    """
    quantized = Decimal(value).quantize(Decimal("0.01")).normalize()
    if quantized == quantized.to_integral_value():
        quantized = quantized.to_integral_value()

    return f"{quantized:f}".replace(".", ",")


def _profile_number(requirement_status) -> str:
    """The number from the candidate profile, or nothing if there is none yet."""
    profile = requirement_status.candidate_profile

    return profile.pkk_number if profile else ""


def build_requirement_item(
    key,
    label,
    completed,
    *,
    required=True,
    automatic=False,
    description="",
    status=None,
):
    """`status` reports a genuine third state; leave it `None` for the default.

    "No data yet" is a different claim from "does not apply here".
    """
    if status is None:
        if not required:
            status = "NOT_REQUIRED"
        elif completed:
            status = "COMPLETED"
        else:
            status = "MISSING"

    return {
        "key": key,
        "label": label,
        "description": description,
        "status": status,
        "required": required,
        "automatic": automatic,
    }


# The certificate's measure, so the item and the certificate print one percent.
# An empty register is a missing observation, so it says NO_DATA rather than
# borrowing NOT_REQUIRED for a different claim.
def build_theory_attendance_item(enrollment, summary):
    """Readiness item fed by the theory attendance register."""
    present, total, _ = summary
    has_register = total > 0
    ratio = theory_attendance_ratio(enrollment, summary)

    return build_requirement_item(
        "theoryAttendance",
        "Obecność na zajęciach teoretycznych",
        has_register and ratio >= THEORY_ATTENDANCE_THRESHOLD,
        required=has_register,
        automatic=True,
        status=None if has_register else "NO_DATA",
        description=(
            f"Odnotowano obecność na {present} z {total} zajęć, "
            f"{format_hours_pl(measured_theory_hours(enrollment, summary))} z "
            f"{format_hours_pl(enrollment.theory_required)} godz. planu "
            f"({int(ratio * 100)}%). Ustawa wymaga co najmniej 80% planu."
            if has_register
            else THEORY_COUNTER_SOURCE_SENTENCE
        ),
    )


def build_readiness_payload(enrollment, *, include_staff_notes=False):
    """The readiness checklist, read only.

    Each document requirement is listed once, and the exam gates read the same rows.
    """
    requirement_status = get_requirement_status(enrollment)
    required_document_types = get_required_course_document_types(enrollment)
    documents = get_course_documents_for_enrollment(enrollment)
    documents_by_type = {document.type: document for document in documents}
    guardian_required = CourseDocumentType.GUARDIAN_CONSENT in required_document_types
    psychological_certificate_required = (
        CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE in required_document_types
    )
    practice_completed = has_completed_practice(enrollment)
    first_aid_completed = (
        requirement_status.first_aid_completed
        or enrollment.first_aid_done >= enrollment.first_aid_required
    )
    # The register's hours are the true count: `theory_done` stopped being
    # written once the register shipped, and is now only the fallback for a
    # school that keeps no register at all.
    theory_summary = get_theory_attendance_summary(enrollment)
    theory_measured_done = measured_theory_hours(enrollment, theory_summary)
    theory_completed = (
        requirement_status.theory_completed
        or requirement_status.theory_passed_in_word
        or theory_measured_done >= enrollment.theory_required
    )
    documents_ready = all(
        is_document_accepted(documents_by_type.get(document_type))
        for document_type in required_document_types
    )
    internal_theory_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_theory_exam_passed
        # Art. 23a: a passed state theory exam exempts the
        # student from the internal exam's theory part too, no staff toggle
        # needed.
        or requirement_status.theory_passed_in_word
    )
    internal_practical_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_practical_exam_passed
    )
    theory_exam_ready = documents_ready
    practical_exam_ready = (
        documents_ready
        and theory_completed
        and first_aid_completed
        and practice_completed
        and internal_theory_ready
        and internal_practical_ready
    )

    # An adult is shown the consent only once somebody delivered one anyway.
    visible_documents = [
        document
        for document in documents
        if guardian_required
        or document.type != CourseDocumentType.GUARDIAN_CONSENT
        or document.status != CourseDocumentStatus.MISSING
    ]
    # A requirement the catalog added after the placeholders were written has no
    # row yet, so it is read here instead, still once.
    items = [
        build_requirement_item(
            document_type.lower(),
            get_course_document_meta(document_type)["label"],
            False,
            description=get_course_document_meta(document_type)["description"],
        )
        for document_type in required_document_types
        if document_type not in documents_by_type
    ]
    items += [
        build_requirement_item(
            "theory",
            "Teoria ukończona lub zdana w WORD",
            theory_completed,
            automatic=(
                theory_measured_done >= enrollment.theory_required
                or requirement_status.theory_passed_in_word
            ),
            description=(
                "Spełnione po ukończeniu teorii w aplikacji albo po "
                "oznaczeniu zdanej teorii w WORD."
            ),
        ),
        build_theory_attendance_item(enrollment, theory_summary),
        build_requirement_item(
            "firstAid",
            "Pierwsza pomoc",
            first_aid_completed,
            automatic=enrollment.first_aid_done >= enrollment.first_aid_required,
        ),
        build_requirement_item(
            "practice",
            "Wymagane godziny praktyki",
            practice_completed,
            automatic=True,
            description=(
                f"Zrealizowano {format_hours_pl(enrollment.practice_done)} z "
                f"{format_hours_pl(enrollment.practice_required)} wymaganych godzin."
            ),
        ),
        build_requirement_item(
            "internalTheoryExam",
            "Egzamin wewnętrzny teoretyczny",
            requirement_status.internal_theory_exam_passed,
            required=requirement_status.internal_exam_required,
        ),
        build_requirement_item(
            "internalPracticalExam",
            "Egzamin wewnętrzny praktyczny",
            requirement_status.internal_practical_exam_passed,
            required=requirement_status.internal_exam_required,
        ),
        # Counted from the documents alone (courses.md), so the label names the documents:
        # beside "Teoria ukończona: Brakuje" a readiness label read as theory already done.
        build_requirement_item(
            "theoryExamReady",
            "Dokumenty do egzaminu teoretycznego",
            theory_exam_ready,
            automatic=True,
            description="Spełnione, gdy komplet dokumentów jest przyjęty.",
        ),
        build_requirement_item(
            "practicalExamReady",
            "Gotowość do egzaminu praktycznego",
            practical_exam_ready,
            automatic=True,
            description=(
                "Wymaga dokumentów, teorii, pierwszej pomocy, jazd i egzaminów wewnętrznych."
            ),
        ),
    ]

    if practical_exam_ready:
        summary_status = "READY_FOR_PRACTICAL_EXAM"
        badge_label = "Gotowy do egzaminu"
    elif not documents_ready:
        summary_status = "MISSING_DOCUMENTS"
        badge_label = "Brakuje dokumentów"
    elif not practice_completed:
        summary_status = "MISSING_LESSONS"
        badge_label = "Brakuje jazd"
    else:
        summary_status = "IN_PROGRESS"
        badge_label = "W trakcie"

    pkk_document = documents_by_type.get(CourseDocumentType.PKK)

    # CourseEnrollment is created only after a successful payment, so payment
    # status is intentionally not part of readiness calculation at this stage.
    return {
        "status": summary_status,
        "badgeLabel": badge_label,
        "theoryExamReady": theory_exam_ready,
        "practicalExamReady": practical_exam_ready,
        "guardianConsentRequired": guardian_required,
        "psychologicalCertificateRequired": psychological_certificate_required,
        "pkkNumber": (
            pkk_document.document_number
            if pkk_document is not None
            else _profile_number(requirement_status)
        ),
        # The note promises staff-only visibility and the office writes things
        # here the learner should not read, so it is blanked for that audience
        # rather than relabelled as public.
        "notes": requirement_status.notes if include_staff_notes else "",
        "updatedAt": requirement_status.updated_at,
        "items": items,
        "documents": visible_documents,
        "manual": requirement_status,
    }
