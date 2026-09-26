from __future__ import annotations

import logging

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER
from apps.common.db_scope import global_scope
from apps.common.observability import log_event
from apps.common.panel_urls import (
    school_outstanding_documentation_url,
    student_course_lessons_url,
)
from apps.schools.models import LessonDocumentationReminder, SchoolStaffMembershipStatus
from apps.schools.models.choices import LessonDocumentationReminderLevel
from apps.schools.selectors.branch_scope import within_branch_scope
from apps.schools.selectors.lesson_documentation import (
    entry_due_level,
    outstanding_official_entries,
)
from apps.schools.services.lesson_documentation import can_lock_lesson_official_entry
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

logger = logging.getLogger(EVENTS_LOGGER)

INSTRUCTOR_LEVELS = (
    LessonDocumentationReminderLevel.INSTRUCTOR_NUDGE,
    LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
)


def reminder_level_for(entry, *, now=None):
    """How late the entry is, turned into who is reminded about it.

    ``entry_due_level`` stays the lateness the inbox, the list and the apps read;
    only the reminder learns that a card the instructor signed is the learner's.
    """
    level = entry_due_level(entry, now=now)
    if (
        level == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
        and entry.instructor_signed_at
        and not entry.student_signed_at
    ):
        return LessonDocumentationReminderLevel.STUDENT_SIGNATURE
    return level


def _documentation_action(entry, level) -> tuple[str, str]:
    if level == LessonDocumentationReminderLevel.STUDENT_SIGNATURE:
        return student_course_lessons_url(entry.enrollment), "Podpisz kartę"
    return school_outstanding_documentation_url(entry.school), "Otwórz wpis"


def _instructor_user(entry):
    instructor = getattr(entry.lesson, "instructor", None)
    return getattr(instructor, "user", None)


def escalation_recipients(entry, *, level):
    if level == LessonDocumentationReminderLevel.STUDENT_SIGNATURE:
        student = entry.enrollment.user
        return [student] if student.is_active else []
    if level in INSTRUCTOR_LEVELS:
        user = _instructor_user(entry)
        return [user] if user is not None else []
    # Memberships allowed to lock this entry. Outside a request nothing sets the
    # tenant scope the reverse relation needs, and the unhandled failure aborted
    # the whole day's run on the first entry that reached this branch.
    with global_scope():
        memberships = list(
            entry.school.staff_memberships.filter(
                status=SchoolStaffMembershipStatus.ACTIVE,
            ).select_related("user")
            # The branch check below reads this per membership, and this runs
            # once per outstanding entry in a daily batch, so without the
            # prefetch a school's whole staff costs a query each, every entry.
            .prefetch_related("branches")
        )
    # Two questions, not one: locking the entry is a capability, reading who
    # the learner is, is a branch. Asking only the first told an office member
    # scoped to one branch the name of a learner from another.
    return [
        membership.user
        for membership in memberships
        if can_lock_lesson_official_entry(membership, entry.lesson)
        and within_branch_scope(membership, entry.lesson)
    ]


def _message_for(entry, level) -> tuple[str, str, str, str]:
    student = entry.student_name_snapshot or "kursantem"
    date_label = entry.lesson_date.strftime("%d.%m.%Y")
    if level == LessonDocumentationReminderLevel.INSTRUCTOR_NUDGE:
        return (
            "Podpisz wpis z jazdy",
            f"Uzupełnij i podpisz wpis z jazdy z {student} ({date_label}).",
            UserNotificationStatus.INFO,
            UserNotificationPriority.MEDIUM,
        )
    if level == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE:
        return (
            "Wpis wciąż niepodpisany",
            f"Wpis z jazdy z {student} ({date_label}) wciąż czeka na podpis.",
            UserNotificationStatus.WARNING,
            UserNotificationPriority.HIGH,
        )
    if level == LessonDocumentationReminderLevel.STUDENT_SIGNATURE:
        return (
            "Podpisz kartę jazdy",
            f"Instruktor podpisał kartę jazdy z {date_label}. "
            "Twój podpis zamyka dokumentację tej jazdy.",
            UserNotificationStatus.INFO,
            UserNotificationPriority.MEDIUM,
        )
    if entry.instructor_signed_at and not entry.student_signed_at:
        return (
            "Karta czeka na kursanta",
            f"Karta jazdy ({date_label}) z {student} czeka na podpis kursanta.",
            UserNotificationStatus.WARNING,
            UserNotificationPriority.HIGH,
        )
    return (
        "Wpis po terminie",
        f"Wpis instruktora ({date_label}) z {student} jest po terminie.",
        UserNotificationStatus.WARNING,
        UserNotificationPriority.HIGH,
    )


def send_documentation_reminder(*, entry, level, now=None) -> int:
    now = now or timezone.now()
    title, message, status, priority = _message_for(entry, level)
    action_url, action_label = _documentation_action(entry, level)
    created = 0
    for recipient in escalation_recipients(entry, level=level):
        try:
            with transaction.atomic():
                notification = create_user_notification(
                    user=recipient,
                    title=title,
                    message=message,
                    notification_type=UserNotificationType.DEADLINE_REMINDER,
                    status=status,
                    priority=priority,
                    school_name=entry.school.name,
                    action_url=action_url,
                    action_label=action_label,
                )
                LessonDocumentationReminder.objects.create(
                    official_entry=entry,
                    level=level,
                    recipient=recipient,
                    notification=notification,
                )
                created += 1
        except IntegrityError:
            # Unique (entry, level, recipient) already exists, idempotent skip.
            continue
    return created


class DocumentationReminderPassIncomplete(RuntimeError):
    """At least one outstanding entry could not be processed this pass."""


def notify_lesson_documentation_reminders(*, now=None) -> int:
    now = now or timezone.now()
    total = 0
    failed = 0
    for entry in outstanding_official_entries(now=now).iterator():
        try:
            level = reminder_level_for(entry, now=now)
            if level is None:
                continue
            total += send_documentation_reminder(entry=entry, level=level, now=now)
        except Exception as error:  # noqa: BLE001
            # This loop runs daily across every school, so one entry raising
            # must not silence the reminder for everything queued behind it.
            # Isolated at the loop rather than trusted to stay absent.
            failed += 1
            log_event(
                logger,
                "lesson_documentation_reminder.entry_failed",
                level=logging.ERROR,
                entry_id=entry.id,
                school_id=entry.school_id,
                error_type=type(error).__name__,
            )
    if failed:
        # Isolating a failure must not hide it: "Created 0" reads exactly like
        # a healthy day. Raising after the pass keeps every entry attempted and
        # still fails the command loudly.
        log_event(
            logger,
            "lesson_documentation_reminder.pass_incomplete",
            level=logging.ERROR,
            sent=total,
            failed=failed,
        )
        raise DocumentationReminderPassIncomplete(
            f"{failed} lesson documentation entries failed to process"
        )
    return total
