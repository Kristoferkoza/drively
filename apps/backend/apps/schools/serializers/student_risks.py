"""Serializers and builders for operational risks on a school student card."""

from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from ..models import (
    CourseDocumentStatus,
    CourseExamStatus,
    CourseExamType,
    CoursePaymentStatus,
    DrivingLessonStatus,
    InstructorAssignmentProposalStatus,
)
from ..services.readiness import get_course_document_meta, get_required_course_document_types


class SchoolStudentRiskSerializer(serializers.Serializer):
    id = serializers.CharField()
    code = serializers.CharField()
    severity = serializers.CharField()
    category = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    actionLabel = serializers.CharField(allow_blank=True)


def build_school_student_risks(enrollment):
    risks = []
    _append_instructor_risks(risks, enrollment)
    _append_document_risks(risks, enrollment)
    _append_payment_risks(risks, enrollment)
    _append_lesson_risks(risks, enrollment)
    _append_exam_risks(risks, enrollment)
    return risks


def _append_risk(
    risks,
    *,
    code,
    severity,
    category,
    title,
    description,
    action_label="",
):
    risks.append(
        {
            "id": f"{code.lower()}:{category.lower()}",
            "code": code,
            "severity": severity,
            "category": category,
            "title": title,
            "description": description,
            "actionLabel": action_label,
        }
    )


def _append_instructor_risks(risks, enrollment):
    active_proposal = _get_active_instructor_proposal(enrollment)
    has_assigned_instructor = bool(enrollment.assigned_instructor_id or enrollment.instructor_name)

    if active_proposal is not None:
        _append_risk(
            risks,
            code="INSTRUCTOR_PROPOSAL_PENDING",
            severity="MEDIUM",
            category="INSTRUCTOR",
            title="Propozycja instruktora czeka na decyzję",
            description=(
                "Kursant musi zaakceptować albo odrzucić propozycję, zanim szkoła "
                "wyśle kolejną zmianę instruktora."
            ),
            action_label="Sprawdź propozycję",
        )
        return

    if not has_assigned_instructor:
        preferred_name = getattr(enrollment, "preferred_instructor_name", "")
        if enrollment.preferred_instructor_id or preferred_name:
            _append_risk(
                risks,
                code="WAITING_FOR_PREFERRED_INSTRUCTOR",
                severity="HIGH",
                category="INSTRUCTOR",
                title="Kursant czeka na wybranego instruktora",
                description=(
                    "Preferencja z zapisu nie jest faktycznym przypisaniem. "
                    "Szkoła powinna przypisać instruktora albo zaproponować alternatywę."
                ),
                action_label="Przypisz lub zaproponuj instruktora",
            )
            return

        _append_risk(
            risks,
            code="MISSING_INSTRUCTOR_ASSIGNMENT",
            severity="HIGH",
            category="INSTRUCTOR",
            title="Brak przypisanego instruktora",
            description=(
                "Kursant nie ma faktycznie przypisanego instruktora, więc nie powinien "
                "jeszcze planować jazd w zwykłym trybie."
            ),
            action_label="Przypisz instruktora",
        )


def _append_document_risks(risks, enrollment):
    documents_by_type = {document.type: document for document in _get_documents(enrollment)}
    missing_labels = []
    correction_labels = []

    for document_type in get_required_course_document_types(enrollment):
        document = documents_by_type.get(document_type)
        label = get_course_document_meta(document_type)["label"]
        if document is None or document.status == CourseDocumentStatus.MISSING:
            missing_labels.append(label)
        elif document.status in {
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        }:
            correction_labels.append(label)
        elif document.status != CourseDocumentStatus.ACCEPTED:
            missing_labels.append(label)

    if correction_labels:
        _append_risk(
            risks,
            code="DOCUMENTS_REQUIRE_CORRECTION",
            severity="HIGH",
            category="DOCUMENT",
            title="Dokumenty wymagają poprawy",
            description=f"Do poprawy: {', '.join(correction_labels)}.",
            action_label="Sprawdź dokumenty",
        )
        return

    if missing_labels:
        _append_risk(
            risks,
            code="DOCUMENTS_MISSING",
            severity="MEDIUM",
            category="DOCUMENT",
            title="Braki formalne w dokumentach",
            description=f"Brakuje lub czeka na akceptację: {', '.join(missing_labels)}.",
            action_label="Uzupełnij dokumenty",
        )


def _append_payment_risks(risks, enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        _append_risk(
            risks,
            code="PAYMENT_MISSING",
            severity="MEDIUM",
            category="PAYMENT",
            title="Brak płatności dla kursu",
            description=(
                "Kurs nie ma powiązanej płatności, więc biuro powinno sprawdzić rozliczenie."
            ),
            action_label="Sprawdź płatność",
        )
        return

    if payment.status == CoursePaymentStatus.FAILED:
        _append_risk(
            risks,
            code="PAYMENT_FAILED",
            severity="HIGH",
            category="PAYMENT",
            title="Płatność odrzucona",
            description=("Płatność za kurs zakończyła się błędem i wymaga kontaktu z kursantem."),
            action_label="Przypomnij o płatności",
        )
        return

    if payment.status == CoursePaymentStatus.REFUNDED:
        _append_risk(
            risks,
            code="PAYMENT_REFUNDED",
            severity="HIGH",
            category="PAYMENT",
            title="Płatność zwrócona w całości",
            description=(
                "Kurs nie ma już pokrycia w płatności, ustal z kursantem dalszy "
                "przebieg kursu i rozliczenie."
            ),
            action_label="Sprawdź rozliczenie",
        )
        return

    if payment.status == CoursePaymentStatus.PARTIALLY_REFUNDED:
        _append_risk(
            risks,
            code="PAYMENT_PARTIALLY_REFUNDED",
            severity="MEDIUM",
            category="PAYMENT",
            title="Płatność częściowo zwrócona",
            description=(
                "Część płatności za kurs została zwrócona, sprawdź, czy zakres "
                "kursu i rozliczenie są aktualne."
            ),
            action_label="Sprawdź rozliczenie",
        )


def _append_lesson_risks(risks, enrollment):
    scheduled_count = _get_count(
        enrollment,
        "scheduled_lessons_count",
        DrivingLessonStatus.SCHEDULED,
    )
    completed_count = _get_count(
        enrollment,
        "completed_lessons_count",
        DrivingLessonStatus.COMPLETED,
    )
    cancelled_count = _get_count(
        enrollment,
        "cancelled_lessons_count",
        DrivingLessonStatus.CANCELLED,
    )
    no_show_count = _get_count(
        enrollment,
        "no_show_lessons_count",
        DrivingLessonStatus.NO_SHOW,
    )
    has_assigned_instructor = bool(enrollment.assigned_instructor_id or enrollment.instructor_name)

    if has_assigned_instructor and scheduled_count == 0 and completed_count == 0:
        _append_risk(
            risks,
            code="FIRST_LESSON_NOT_SCHEDULED",
            severity="MEDIUM",
            category="LESSON",
            title="Brak zaplanowanej pierwszej jazdy",
            description=(
                "Instruktor jest przypisany, ale kursant nie ma jeszcze żadnej zaplanowanej jazdy."
            ),
            action_label="Zaplanuj pierwszą jazdę",
        )

    if cancelled_count >= 2:
        _append_risk(
            risks,
            code="MANY_CANCELLED_LESSONS",
            severity="LOW",
            category="LESSON",
            title="Wiele odwołanych jazd",
            description=(
                f"Ten kurs ma już {cancelled_count} odwołane jazdy. Warto sprawdzić przyczynę."
            ),
            action_label="Przejrzyj lekcje",
        )

    if no_show_count > 0:
        _append_risk(
            risks,
            code="LESSON_NO_SHOW",
            severity="MEDIUM",
            category="LESSON",
            title="Nieobecność na jeździe",
            description=(
                f"Ten kurs ma {no_show_count} oznaczoną nieobecność. "
                "Warto ustalić z kursantem kolejny termin i zasady odrabiania."
            ),
            action_label="Skontaktuj się z kursantem",
        )

    if has_assigned_instructor and scheduled_count == 0 and completed_count > 0:
        days_since_last_lesson = _get_days_since(enrollment.last_lesson_at)
        if days_since_last_lesson is not None and days_since_last_lesson >= 14:
            _append_risk(
                risks,
                code="NO_RECENT_ACTIVITY",
                severity="LOW",
                category="LESSON",
                title="Brak aktywności w jazdach",
                description=(
                    f"Ostatnia jazda odbyła się {days_since_last_lesson} dni temu, "
                    "a kolejna nie jest zaplanowana."
                ),
                action_label="Zaplanuj kolejną jazdę",
            )


def _append_exam_risks(risks, enrollment):
    upcoming_practical_exam = _get_upcoming_practical_exam(enrollment)
    if upcoming_practical_exam is None:
        return

    remaining_practice_units = max(enrollment.practice_required - enrollment.practice_done, 0)
    if remaining_practice_units == 0:
        return

    _append_risk(
        risks,
        code="PRACTICE_HOURS_LOW_BEFORE_EXAM",
        severity="MEDIUM",
        category="EXAM",
        title="Mało godzin praktyki przed egzaminem",
        description=(
            "Kursant ma zaplanowany egzamin praktyczny w ciągu 14 dni, "
            f"a do realizacji pozostało {remaining_practice_units} godz. praktyki."
        ),
        action_label="Sprawdź plan jazd",
    )


def _get_documents(enrollment):
    documents = getattr(enrollment, "prefetched_course_documents", None)
    if documents is not None:
        return documents
    return enrollment.documents.all()


def _get_active_instructor_proposal(enrollment):
    now = timezone.now()
    proposals = getattr(enrollment, "prefetched_instructor_assignment_proposals", None)
    if proposals is None:
        proposals = enrollment.instructor_assignment_proposals.all()

    for proposal in proposals:
        if (
            proposal.status == InstructorAssignmentProposalStatus.PENDING
            and proposal.expires_at > now
        ):
            return proposal
    return None


def _get_count(enrollment, attr_name, status):
    annotated_count = getattr(enrollment, attr_name, None)
    if annotated_count is not None:
        return annotated_count
    return enrollment.driving_lessons.filter(status=status).count()


def _get_days_since(value):
    if value is None:
        return None
    return (timezone.now() - value).days


def _get_upcoming_practical_exam(enrollment):
    now = timezone.now()
    deadline = now + timedelta(days=14)
    exams = getattr(enrollment, "prefetched_course_exams", None)
    if exams is None:
        exams = enrollment.exams.all()

    for exam in exams:
        if (
            exam.type == CourseExamType.PRACTICAL
            and exam.status == CourseExamStatus.SCHEDULED
            and exam.scheduled_at is not None
            and now <= exam.scheduled_at <= deadline
        ):
            return exam
    return None
