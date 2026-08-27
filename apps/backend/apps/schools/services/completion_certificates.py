"""Issuing the certificate of completed training (L26-DOC-07).

Art. 27 ust. 4-5 ustawy o kierujących pojazdami (t.j. Dz.U. 2025 poz. 1226):
a school may hand the certificate only to a person who

1. attended at least 80% of the theory classes,
2. completed the practical training in full,
3. passed the internal exam (both parts),

and the school manager signs it. All three are checked here, against the
enrollment's own numbers, and a refused attempt is written down, the criterion
is a refusal gate, not a hidden button, so "we never issued it" has to leave a
record of why.

L26-LEX-05: a student who passed the state theory exam before or independent
of enrollment is exempt from condition 1 and from the theory half of
condition 3, by force of art. 23a, not by a school decision (art. 27 ust. 4a
gives this person a separate, relaxed certificate condition). The exemption
is read from ``theory_passed_in_word``, already set whenever a passed
``CourseExam(kind=STATE, type=THEORY)`` exists for this enrollment, whatever
its date.

Out of scope for this slice, deliberately: the printed layout of the document.
Art. 27 allows electronic course records **except** the certificate itself, so
the required form still needs a human decision (backlog note, §17). Nothing here
prints or claims compliance with an official template.
"""

from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import (
    CourseEnrollment,
    DrivingSchool,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from ..selectors.theory import get_theory_attendance_summary
from ..services.readiness.requirements import get_or_create_requirement_status

# Art. 27 ust. 4: at least 80% of the theory classes.
THEORY_ATTENDANCE_THRESHOLD = Decimal("0.8")

REQUIREMENT_LABELS = {
    "theory_attendance": "Uczestnictwo w co najmniej 80% zajęć teoretycznych",
    "practice_completed": "Odbyte w całości zajęcia praktyczne",
    "internal_exam_passed": "Zdany egzamin wewnętrzny (teoria i praktyka)",
}


def _ratio(done, required) -> Decimal:
    """Share of completed classes, where "no classes required" counts as full.

    A course whose plan says zero theory hours cannot fail an attendance
    threshold that has nothing to measure.
    """
    required = Decimal(required or 0)
    if required <= 0:
        return Decimal(1)
    return Decimal(done or 0) / required


def evaluate_completion_eligibility(enrollment) -> dict:
    """Measure the statutory conditions for one enrollment.

    Returns the measured values plus the list of unmet condition keys. The
    internal exam is required regardless of the school's ``internal_exam_required``
    switch: that flag governs the school's own readiness checklist, and a school
    setting cannot waive a condition the act puts on the certificate. An
    art. 23a exemption is not a school setting either, it is read straight
    from the state exam result.
    """
    requirement_status = get_or_create_requirement_status(enrollment)
    theory_exempt_state_exam = requirement_status.theory_passed_in_word

    theory_present, theory_total, theory_hours = get_theory_attendance_summary(enrollment)
    if theory_total:
        # QA-WEB-057: the act's 80% is a share of the course's planned theory
        # (`theory_required`), not a share of the classes marked so far. Two
        # classes recorded out of two marked is not "100%" on a thirty-hour
        # course; the numerator is the hours the register says the student
        # actually attended, the denominator stays the course's own plan.
        theory_ratio = _ratio(theory_hours, enrollment.theory_required)
    else:
        # No register for this student, online theory, or a school still
        # keeping the declared count. Fall back to what it declares.
        theory_ratio = _ratio(enrollment.theory_done, enrollment.theory_required)
    practice_ratio = _ratio(enrollment.practice_done, enrollment.practice_required)

    checks = {
        "theory_attendance": theory_exempt_state_exam
        or theory_ratio >= THEORY_ATTENDANCE_THRESHOLD,
        "practice_completed": practice_ratio >= Decimal(1),
        "internal_exam_passed": (
            (theory_exempt_state_exam or requirement_status.internal_theory_exam_passed)
            and requirement_status.internal_practical_exam_passed
        ),
    }

    return {
        "eligible": all(checks.values()),
        "missing": [key for key, passed in checks.items() if not passed],
        "checks": checks,
        "snapshot": {
            "theoryDone": str(theory_hours if theory_total else enrollment.theory_done),
            "theoryRequired": str(enrollment.theory_required),
            "theoryAttendancePercent": int(theory_ratio * 100),
            "theoryClassesAttended": theory_present,
            "theoryClassesHeld": theory_total,
            "theoryExemptStateExam": theory_exempt_state_exam,
            "practiceDone": str(enrollment.practice_done),
            "practiceRequired": str(enrollment.practice_required),
            "internalTheoryExamPassed": requirement_status.internal_theory_exam_passed,
            "internalPracticalExamPassed": requirement_status.internal_practical_exam_passed,
        },
    }


def _next_certificate_number(school, *, issued_at) -> str:
    """``<kolejny>/<rok>`` within the school, counted from what exists.

    Counted rather than stored on the school: a counter column would need its
    own locking story, and the unique constraint on (school, number) is what
    actually keeps two certificates from sharing a number.
    """
    year = timezone.localtime(issued_at).year
    issued_this_year = TrainingCompletionCertificate.objects.filter(
        school=school,
        issued_at__year=year,
    ).count()
    return f"{issued_this_year + 1}/{year}"


@transaction.atomic
def _issue_when_eligible(enrollment, *, issued_by):
    """Issue inside one transaction, or report back what stopped it.

    Returns ``(certificate, existing, evaluation)`` instead of raising on a
    refusal: raising from here would roll back the very refusal record the
    criterion asks for.
    """
    # Lock the enrollment so two managers pressing the button at once cannot
    # produce two certificates for the same course, and the school so they
    # cannot both count the same N and build the same number: the unique
    # constraint would then reject the second insert with an unexplained 500
    # instead of giving it the next number.
    DrivingSchool.objects.select_for_update(of=("self",)).get(pk=enrollment.school_id)
    locked = CourseEnrollment.objects.select_for_update(of=("self",)).get(pk=enrollment.pk)
    existing = TrainingCompletionCertificate.objects.filter(enrollment=locked).first()
    if existing is not None:
        return None, existing, None

    evaluation = evaluate_completion_eligibility(locked)
    if not evaluation["eligible"]:
        return None, None, evaluation

    issued_at = timezone.now()
    certificate = TrainingCompletionCertificate.objects.create(
        enrollment=locked,
        school=locked.school,
        number=_next_certificate_number(locked.school, issued_at=issued_at),
        issued_at=issued_at,
        issued_by=issued_by,
        requirements_snapshot=evaluation["snapshot"],
    )
    return certificate, None, evaluation


def issue_training_completion_certificate(enrollment, *, issued_by):
    """Issue the certificate, or refuse and record the attempt.

    Raises ``ValidationError`` when the statutory conditions are unmet, after
    writing the refusal, outside the issuing transaction so the trace survives,
    or when a certificate already exists, because re-issuing would quietly give
    one course a second document under a different number.
    """
    certificate, existing, evaluation = _issue_when_eligible(enrollment, issued_by=issued_by)
    if certificate is not None:
        return certificate

    if existing is not None:
        raise DRFValidationError(
            {"detail": f"Zaświadczenie dla tego kursu zostało już wydane (nr {existing.number})."}
        )

    TrainingCompletionCertificateRefusal.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        requested_by=issued_by,
        missing_requirements=evaluation["missing"],
        requirements_snapshot=evaluation["snapshot"],
    )
    raise DRFValidationError(
        {
            "detail": "Nie można wydać zaświadczenia, kurs nie spełnia wymagań ustawowych.",
            "missing": [REQUIREMENT_LABELS[key] for key in evaluation["missing"]],
        }
    )
