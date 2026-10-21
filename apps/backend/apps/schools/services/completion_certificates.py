"""Issuing the certificate art. 27 ust. 4-5 allows, on three conditions checked here.

A refused attempt is written down, because "we never issued it" has to leave a record of why. The art. 23a exemption from the theory conditions is read from the state exam result, not decided by the school.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import (
    CourseEnrollment,
    DrivingSchool,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from ..presenters.users import get_user_display_name
from ..selectors.enrollment_state import has_completed_practice
from ..selectors.theory import (
    THEORY_ATTENDANCE_THRESHOLD,
    get_theory_attendance_summary,
    measured_theory_hours,
    theory_attendance_ratio,
    theory_source_label,
)
from ..services.readiness.requirements import get_or_create_requirement_status

REQUIREMENT_LABELS = {
    "theory_attendance": "Uczestnictwo w co najmniej 80% zajęć teoretycznych",
    "practice_completed": "Odbyte w całości zajęcia praktyczne",
    "internal_exam_passed": "Zdany egzamin wewnętrzny (teoria i praktyka)",
}


def evaluate_completion_eligibility(enrollment) -> dict:
    """Measure the statutory conditions for one enrollment, with the unmet keys.

    The internal exam counts whatever ``internal_exam_required`` says, because a school setting cannot waive a condition the act puts on the certificate.
    """
    requirement_status = get_or_create_requirement_status(enrollment)
    theory_exempt_state_exam = requirement_status.theory_passed_in_word

    theory_summary = get_theory_attendance_summary(enrollment)
    theory_present, theory_total, _ = theory_summary
    theory_ratio = theory_attendance_ratio(enrollment, theory_summary)

    checks = {
        "theory_attendance": theory_exempt_state_exam
        or theory_ratio >= THEORY_ATTENDANCE_THRESHOLD,
        "practice_completed": has_completed_practice(enrollment),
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
            "theoryDone": str(measured_theory_hours(enrollment, theory_summary)),
            "theoryRequired": str(enrollment.theory_required),
            "firstAidDone": str(enrollment.first_aid_done),
            "firstAidRequired": str(enrollment.first_aid_required),
            "theoryAttendancePercent": int(theory_ratio * 100),
            "theoryClassesAttended": theory_present,
            "theoryClassesHeld": theory_total,
            "theorySourceLabel": theory_source_label(theory_total),
            "theoryExemptStateExam": theory_exempt_state_exam,
            "practiceDone": str(enrollment.practice_done),
            "practiceRequired": str(enrollment.practice_required),
            "internalTheoryExamPassed": requirement_status.internal_theory_exam_passed,
            "internalPracticalExamPassed": requirement_status.internal_practical_exam_passed,
        },
    }


def _issued_details(enrollment, issued_by) -> dict:
    """Everything the sheet states besides the measured hours, as it stands at issue."""
    student = enrollment.user
    school = enrollment.school
    # A deleted account left its real identity on the enrollment, which the register prints too.
    anonymized = bool(student.anonymized_at)
    return {
        "issuedByName": get_user_display_name(issued_by),
        "school": {
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "registryNumber": school.registry_number,
        },
        "student": {
            "fullName": enrollment.student_name if anonymized else get_user_display_name(student),
            "birthDate": enrollment.student_birth_date if anonymized else student.birth_date,
        },
        "training": {
            "category": enrollment.category,
            "courseLabel": enrollment.course_label,
            "startedAt": enrollment.started_at,
            "closedAt": enrollment.closed_at,
        },
    }


def _next_certificate_number(school, *, issued_at) -> str:
    """``<kolejny>/<rok>`` within the school, counted from what exists.

    Counted rather than stored, because the unique constraint on (school, number) is what actually keeps two certificates apart.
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

    Returns rather than raises, because raising would roll back the refusal record itself.
    """
    # Lock the enrolment and the school: two managers pressing at once would
    # otherwise build the same number and meet the constraint as a bare 500.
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
        issued_details=_issued_details(locked, issued_by),
    )
    return certificate, None, evaluation


def issue_training_completion_certificate(enrollment, *, issued_by):
    """Issue the certificate, or refuse and record the attempt.

    The refusal is written outside the issuing transaction so the trace survives the raise.
    """
    certificate, existing, evaluation = _issue_when_eligible(enrollment, issued_by=issued_by)
    if certificate is not None:
        return certificate

    if existing is not None:
        raise DRFValidationError(
            {"detail": f"Zaświadczenie dla tego kursu zostało już wydane (nr {existing.number})."},
            code="certificate_already_issued",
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
            "detail": "Nie można wydać zaświadczenia. Kurs nie spełnia jeszcze wymagań ustawowych.",
            "missing": [REQUIREMENT_LABELS[key] for key in evaluation["missing"]],
        },
        code="course_requirements_unmet",
    )
