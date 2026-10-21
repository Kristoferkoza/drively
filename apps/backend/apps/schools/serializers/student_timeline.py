"""Serializers and builders for the school student operational timeline."""

from django.utils import timezone
from rest_framework import serializers

from ..models import (
    CourseDocumentStatus,
    CourseExamStatus,
    CourseInstructorAssignmentHistoryAction,
    CoursePaymentStatus,
    DrivingLessonStatus,
)
from ..presenters.exams import get_exam_display_label
from ..presenters.users import get_membership_display_name, get_user_display_name
from ..services.readiness import get_course_document_meta

MAX_STUDENT_TIMELINE_ITEMS = 20


class SchoolStudentTimelineItemSerializer(serializers.Serializer):
    id = serializers.CharField()
    type = serializers.CharField()
    category = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    actorName = serializers.CharField(allow_blank=True)
    relatedObjectUuid = serializers.CharField(allow_blank=True)
    occurredAt = serializers.DateTimeField()


def build_school_student_timeline(enrollment):
    events = []
    _append_course_event(events, enrollment)
    _append_payment_events(events, enrollment)
    _append_instructor_events(events, enrollment)
    _append_practice_hours_events(events, enrollment)
    _append_document_events(events, enrollment)
    _append_lesson_events(events, enrollment)
    _append_exam_events(events, enrollment)

    events.sort(key=lambda event: event["occurredAt"], reverse=True)
    return events[:MAX_STUDENT_TIMELINE_ITEMS]


def _append_event(
    events,
    *,
    event_id,
    event_type,
    category,
    title,
    occurred_at,
    description="",
    actor_name="",
    related_uuid="",
):
    if occurred_at is None:
        return

    events.append(
        {
            "id": event_id,
            "type": event_type,
            "category": category,
            "title": title,
            "description": description,
            "actorName": actor_name,
            "relatedObjectUuid": related_uuid,
            "occurredAt": occurred_at,
        }
    )


def _append_course_event(events, enrollment):
    _append_event(
        events,
        event_id=f"course:{enrollment.uuid}:enrolled",
        event_type="COURSE_ENROLLED",
        category="COURSE",
        title="Zapis na kurs",
        description=_get_course_description(enrollment),
        related_uuid=str(enrollment.uuid),
        occurred_at=enrollment.created_at,
    )


def _append_payment_events(events, enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return

    # A refunded payment still succeeded once, the timeline keeps the original
    # charge and adds the refund as its own event instead of erasing history.
    if payment.status == CoursePaymentStatus.FAILED:
        event_type = "PAYMENT_FAILED"
        event_key = "failed"
        title = "Płatność odrzucona"
    else:
        event_type = "PAYMENT_SUCCEEDED"
        event_key = "succeeded"
        title = "Płatność opłacona"

    _append_event(
        events,
        event_id=f"payment:{payment.uuid}:{event_key}",
        event_type=event_type,
        category="PAYMENT",
        title=title,
        description=f"Kwota: {_format_money(payment.amount)}",
        related_uuid=str(payment.uuid),
        occurred_at=payment.paid_at or payment.created_at,
    )

    if payment.refunded_amount > 0:
        full_refund = payment.status == CoursePaymentStatus.REFUNDED
        _append_event(
            events,
            event_id=f"payment:{payment.uuid}:refunded",
            event_type="PAYMENT_REFUNDED",
            category="PAYMENT",
            title="Zwrot płatności" if full_refund else "Częściowy zwrot płatności",
            description=f"Kwota zwrotu: {_format_money(payment.refunded_amount)}",
            related_uuid=str(payment.uuid),
            occurred_at=payment.refunded_at or payment.created_at,
        )


def _append_instructor_events(events, enrollment):
    history_entries = getattr(enrollment, "prefetched_instructor_assignment_history", None)
    if history_entries is None:
        history_entries = enrollment.instructor_assignment_history.select_related(
            "previous_instructor",
            "previous_instructor__user",
            "assigned_instructor",
            "assigned_instructor__user",
            "changed_by",
        ).order_by("-created_at", "-id")

    for history in history_entries:
        title = _get_instructor_history_title(history)
        description = history.note
        if not description:
            description = _get_instructor_history_description(history)
        _append_event(
            events,
            event_id=f"instructor-history:{history.uuid}",
            event_type=f"INSTRUCTOR_{history.action}",
            category="INSTRUCTOR",
            title=title,
            description=description,
            actor_name=_get_actor_name(history.changed_by),
            related_uuid=str(history.uuid),
            occurred_at=history.created_at,
        )


def _append_practice_hours_events(events, enrollment):
    additions = enrollment.practice_hours_additions.select_related("created_by").order_by(
        "-created_at", "-id"
    )
    for addition in additions:
        hours = f"{addition.hours.normalize():f}".replace(".", ",")
        # No amount: the timeline is read with students:view, money only with finances:view.
        description = f"+{hours} godz. · {addition.reason}"
        _append_event(
            events,
            event_id=f"practice-hours:{addition.uuid}",
            event_type="PRACTICE_HOURS_ADDED",
            category="COURSE",
            title="Dodano godziny jazd",
            description=description,
            actor_name=_get_actor_name(addition.created_by),
            related_uuid=str(addition.uuid),
            occurred_at=addition.created_at,
        )


def _append_document_events(events, enrollment):
    documents = getattr(enrollment, "prefetched_course_documents", None)
    if documents is None:
        documents = enrollment.documents.select_related("verified_by")

    status_to_type = {
        CourseDocumentStatus.RECEIVED: "DOCUMENT_RECEIVED",
        CourseDocumentStatus.PENDING: "DOCUMENT_PENDING",
        CourseDocumentStatus.ACCEPTED: "DOCUMENT_ACCEPTED",
        CourseDocumentStatus.NEEDS_CORRECTION: "DOCUMENT_NEEDS_CORRECTION",
        CourseDocumentStatus.REJECTED: "DOCUMENT_REJECTED",
    }
    status_to_title = {
        CourseDocumentStatus.RECEIVED: "Dokument otrzymany",
        CourseDocumentStatus.PENDING: "Dokument czeka na weryfikację",
        CourseDocumentStatus.ACCEPTED: "Dokument zaakceptowany",
        CourseDocumentStatus.NEEDS_CORRECTION: "Dokument do poprawy",
        CourseDocumentStatus.REJECTED: "Dokument odrzucony",
    }

    for document in documents:
        event_type = status_to_type.get(document.status)
        if event_type is None:
            continue
        document_label = get_course_document_meta(document.type)["label"]
        description_parts = [document_label]
        if document.note:
            description_parts.append(document.note)
        _append_event(
            events,
            event_id=f"document:{document.uuid}:{document.status.lower()}",
            event_type=event_type,
            category="DOCUMENT",
            title=status_to_title[document.status],
            description=" · ".join(description_parts),
            actor_name=_get_actor_name(document.verified_by),
            related_uuid=str(document.uuid),
            occurred_at=document.verified_at or document.updated_at,
        )


def _append_lesson_events(events, enrollment):
    lessons = getattr(enrollment, "prefetched_recent_lessons", None)
    if lessons is None:
        lessons = enrollment.driving_lessons.select_related(
            "completed_by",
            "no_show_marked_by",
            "instructor",
            "instructor__user",
            "vehicle",
        ).order_by("-starts_at", "-id")

    status_to_type = {
        DrivingLessonStatus.PROPOSED: "LESSON_PROPOSED",
        DrivingLessonStatus.SCHEDULED: "LESSON_SCHEDULED",
        DrivingLessonStatus.COMPLETED: "LESSON_COMPLETED",
        DrivingLessonStatus.CANCELLED: "LESSON_CANCELLED",
        DrivingLessonStatus.EXPIRED: "LESSON_EXPIRED",
        DrivingLessonStatus.NO_SHOW: "LESSON_NO_SHOW",
    }
    status_to_title = {
        DrivingLessonStatus.PROPOSED: "Propozycja lekcji",
        DrivingLessonStatus.SCHEDULED: "Lekcja zaplanowana",
        DrivingLessonStatus.COMPLETED: "Lekcja odbyta",
        DrivingLessonStatus.CANCELLED: "Lekcja odwołana",
        DrivingLessonStatus.EXPIRED: "Propozycja lekcji wygasła",
        DrivingLessonStatus.NO_SHOW: "Nieobecność na lekcji",
    }

    for lesson in lessons:
        event_type = status_to_type.get(lesson.status)
        if event_type is None:
            continue
        description = _get_lesson_description(lesson)
        occurred_at = lesson.starts_at
        actor_name = ""
        if lesson.status == DrivingLessonStatus.COMPLETED:
            occurred_at = lesson.completed_at or lesson.ends_at
            actor_name = _get_actor_name(lesson.completed_by)
            if lesson.completion_note:
                description = f"{description} · {lesson.completion_note}"
        elif lesson.status in (
            DrivingLessonStatus.CANCELLED,
            DrivingLessonStatus.EXPIRED,
        ):
            actor_name = _get_actor_name(lesson.cancelled_by)
            occurred_at = lesson.cancelled_at or lesson.updated_at
            if lesson.cancellation_reason:
                description = f"{description} · {lesson.cancellation_reason}"
        elif lesson.status == DrivingLessonStatus.NO_SHOW:
            actor_name = _get_actor_name(lesson.no_show_marked_by)
            occurred_at = lesson.no_show_marked_at or lesson.updated_at
            if lesson.no_show_note:
                description = f"{description} · {lesson.no_show_note}"
        _append_event(
            events,
            event_id=f"lesson:{lesson.uuid}:{lesson.status.lower()}",
            event_type=event_type,
            category="LESSON",
            title=status_to_title[lesson.status],
            description=description,
            actor_name=actor_name,
            related_uuid=str(lesson.uuid),
            occurred_at=occurred_at,
        )


def _append_exam_events(events, enrollment):
    exams = getattr(enrollment, "prefetched_course_exams", None)
    if exams is None:
        exams = enrollment.exams.select_related("created_by", "updated_by")

    status_to_type = {
        CourseExamStatus.SCHEDULED: "EXAM_SCHEDULED",
        CourseExamStatus.PASSED: "EXAM_PASSED",
        CourseExamStatus.FAILED: "EXAM_FAILED",
        CourseExamStatus.CANCELLED: "EXAM_CANCELLED",
    }
    status_to_title = {
        CourseExamStatus.SCHEDULED: "Egzamin zaplanowany",
        CourseExamStatus.PASSED: "Egzamin zdany",
        CourseExamStatus.FAILED: "Egzamin niezdany",
        CourseExamStatus.CANCELLED: "Egzamin odwołany",
    }

    for exam in exams:
        event_type = status_to_type.get(exam.status)
        if event_type is None:
            continue
        description = get_exam_display_label(exam)
        if exam.result_note:
            description = f"{description} · {exam.result_note}"
        _append_event(
            events,
            event_id=f"exam:{exam.uuid}:{exam.status.lower()}",
            event_type=event_type,
            category="EXAM",
            title=status_to_title[exam.status],
            description=description,
            actor_name=_get_actor_name(exam.updated_by or exam.created_by),
            related_uuid=str(exam.uuid),
            occurred_at=exam.scheduled_at or exam.updated_at,
        )


def _get_course_description(enrollment):
    label = enrollment.course_label or f"Kurs kategorii {enrollment.category}"
    return f"{label} · kat. {enrollment.category}"


def _get_instructor_history_title(history):
    action_to_title = {
        CourseInstructorAssignmentHistoryAction.ASSIGNED: "Instruktor przypisany",
        CourseInstructorAssignmentHistoryAction.CHANGED: "Instruktor zmieniony",
        CourseInstructorAssignmentHistoryAction.PREFERENCE_OVERRIDE: (
            "Instruktor przypisany wbrew wyborowi kursanta"
        ),
        CourseInstructorAssignmentHistoryAction.UNASSIGNED: "Przypisanie instruktora usunięte",
        CourseInstructorAssignmentHistoryAction.NOTE_UPDATED: "Notatka przypisania zaktualizowana",
        CourseInstructorAssignmentHistoryAction.PROPOSAL_SENT: "Propozycja instruktora wysłana",
        CourseInstructorAssignmentHistoryAction.PROPOSAL_CANCELLED: (
            "Propozycja instruktora anulowana"
        ),
        CourseInstructorAssignmentHistoryAction.PROPOSAL_ACCEPTED: (
            "Propozycja instruktora zaakceptowana"
        ),
        CourseInstructorAssignmentHistoryAction.PROPOSAL_DECLINED: (
            "Propozycja instruktora odrzucona"
        ),
        CourseInstructorAssignmentHistoryAction.PROPOSAL_EXPIRED: "Propozycja instruktora wygasła",
    }
    return action_to_title[history.action]


def _get_instructor_history_description(history):
    previous_name = get_membership_display_name(history.previous_instructor)
    assigned_name = get_membership_display_name(history.assigned_instructor)
    if previous_name and assigned_name:
        return f"{previous_name} → {assigned_name}"
    if assigned_name:
        return assigned_name
    if previous_name:
        return previous_name
    return ""


def _get_lesson_description(lesson):
    local_start = timezone.localtime(lesson.starts_at)
    local_end = timezone.localtime(lesson.ends_at)
    time_range = f"{local_start:%d.%m.%Y %H:%M}-{local_end:%H:%M}"
    description_parts = [time_range, lesson.get_topic_display()]
    instructor_name = get_membership_display_name(lesson.instructor)
    if instructor_name:
        description_parts.append(instructor_name)
    if lesson.start_location:
        description_parts.append(f"Start: {lesson.start_location}")
    return " · ".join(description_parts)


def _get_actor_name(user):
    if user is None:
        return ""
    return get_user_display_name(user)


def _format_money(amount):
    return f"{amount / 100:.2f} zł".replace(".", ",")
