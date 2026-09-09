from decimal import Decimal

from apps.schools.models import CourseDocumentType
from apps.schools.selectors.theory import get_theory_attendance_summary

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

    The counters are Decimal, and putting one straight into a sentence produced
    "Zrealizowano 12.00 z 30.00 wymaganych godzin": an English decimal point in
    Polish copy, with two zeros nobody reads.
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
    """`status` lets a caller report a genuine third state:
    "no data yet" is a different claim from "does not apply here", so it must
    not collapse into the same `NOT_REQUIRED` value the default derivation
    below produces. Leave it `None` to keep that derivation.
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


def build_document_requirement_item(document_type, document, *, required=True):
    meta = get_course_document_meta(document_type)
    return build_requirement_item(
        document_type.lower(),
        meta["label"],
        is_document_accepted(document),
        required=required,
        description=meta["description"],
    )


# Art. 27 ust. 4: the certificate needs attendance at at least 80% of the
# theory classes. The checklist reports what the register says; it does not
# grade the course, the statutory gate itself lives with the certificate.
# An empty register is a missing observation,
# not a rule that says attendance does not apply here, so an empty register
# reports its own "NO_DATA" status instead of reusing NOT_REQUIRED for a
# different claim.
THEORY_ATTENDANCE_THRESHOLD = Decimal("0.8")


def build_theory_attendance_item(*, present, total):
    """Readiness item fed by the theory attendance register."""
    has_register = total > 0
    share = Decimal(present) / Decimal(total) if has_register else Decimal(0)
    percent = int(share * 100)

    return build_requirement_item(
        "theoryAttendance",
        "Obecność na zajęciach teoretycznych",
        has_register and share >= THEORY_ATTENDANCE_THRESHOLD,
        required=has_register,
        automatic=True,
        status=None if has_register else "NO_DATA",
        description=(
            f"Odnotowano obecność na {present} z {total} zajęć ({percent}%). "
            "Ustawa wymaga co najmniej 80%."
            if has_register
            # The learner reads this card too, so it does not talk about them
            # in the third person.
            else "Szkoła nie odnotowała jeszcze obecności na zajęciach teoretycznych."
        ),
    )


def build_readiness_payload(enrollment, *, include_staff_notes=False):
    """The readiness checklist, read only.

    The required set comes from the catalog, so a requirement whose placeholder
    row does not exist yet still reads as missing, which is the truth. Writing
    that row belongs to the paths that create a course and to the first save of
    the checklist, which creates it for any required type it is given.
    """
    requirement_status = get_requirement_status(enrollment)
    required_document_types = get_required_course_document_types(enrollment)
    documents = get_course_documents_for_enrollment(enrollment)
    documents_by_type = {document.type: document for document in documents}
    guardian_required = CourseDocumentType.GUARDIAN_CONSENT in required_document_types
    psychological_certificate_required = (
        CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE in required_document_types
    )
    practice_completed = enrollment.practice_done >= enrollment.practice_required
    first_aid_completed = (
        requirement_status.first_aid_completed
        or enrollment.first_aid_done >= enrollment.first_aid_required
    )
    # theory_done stopped being written once the attendance register shipped
    # the attendance register; a student with a full register still measured
    # 0 against it. The register's hours are the true count, theory_done is
    # only a fallback for a school that keeps no register at all (total == 0),
    # same rule as the certificate gate and the course-closure snapshot.
    theory_present, theory_total, theory_hours = get_theory_attendance_summary(enrollment)
    theory_measured_done = theory_hours if theory_total else enrollment.theory_done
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

    items = [
        build_document_requirement_item(
            CourseDocumentType.PKK,
            documents_by_type.get(CourseDocumentType.PKK),
        ),
        build_document_requirement_item(
            CourseDocumentType.MEDICAL_CERTIFICATE,
            documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE),
        ),
        build_document_requirement_item(
            CourseDocumentType.GUARDIAN_CONSENT,
            documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT),
            required=guardian_required,
        ),
    ]
    if psychological_certificate_required:
        items.append(
            build_document_requirement_item(
                CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE,
                documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE),
            )
        )

    items.extend(
        [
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
            build_theory_attendance_item(present=theory_present, total=theory_total),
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
            build_requirement_item(
                "theoryExamReady",
                "Gotowość do egzaminu teoretycznego",
                theory_exam_ready,
                automatic=True,
                description="Wymaga kompletu dokumentów formalnych.",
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
    )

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
        # the checklist note's own placeholder promises staff-only
        # visibility ("dla pracowników szkoły"), but the payload used to be
        # sent unfiltered to the student's own readiness view too. Blank it
        # out for that audience instead of relabeling the field as public,
        # because the office already writes things here that are not meant
        # for the student (e.g. suspicion about a mismatched PESEL).
        "notes": requirement_status.notes if include_staff_notes else "",
        "updatedAt": requirement_status.updated_at,
        "items": items,
        "documents": documents,
        "manual": requirement_status,
    }
