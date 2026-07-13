"""Read model for the school operational inbox (OPS-001, OPS-002).

This slice implements the reusable framework -- one item shape, a
permission-gated provider registry and a date-bucket engine -- plus
providers for two event types: ``LESSON_DOCUMENTATION_MISSING`` and
``LESSON_SIGNATURE_MISSING``. ``INSTRUCTOR_PROPOSAL_PENDING`` and the
remaining backlog event types are deliberately left for a later slice to
keep this one within budget; see ``PROVIDERS`` below for the registry
later slices extend without changing this shape.

Bucket engine (OPS-002): for any ``dueAt``-based item, ``przeterminowane``
if overdue, ``dzis`` if due today (local date), ``w_tym_tygodniu`` if due
by the end of the current ISO week (Monday-Sunday), otherwise ``pozniej``.
Additionally, an orthogonal ``pilne`` flag is set when the item is overdue
or due within the next 24h. This is a mechanical, reversible engineering
default for date-based prioritization -- it is reused by every future
dated event type, not invented per type. It intentionally does not cover
undated-priority logic (the backlog's "przyczyny bez terminu" case), which
is out of scope for this slice. ``bucket_for_due_at`` is exposed generically
here for the next dated event type a future slice adds (e.g. instructor
proposals), even though no current provider calls it yet.

Every provider re-queries live source state (``outstanding_official_entries``)
on every call, so a resolved cause -- documentation signed -- vanishes
automatically with no separate "resolved" flag to maintain.
"""

from __future__ import annotations

from collections import Counter
from datetime import timedelta

from django.utils import timezone

from ..models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
    OperationsInboxBucket,
    OperationsInboxEventType,
)
from ..permissions import LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS, has_any_work_permission
from .lesson_documentation import entry_due_level, outstanding_official_entries


def _current_week_end(now):
    today = timezone.localdate(now)
    return today - timedelta(days=today.weekday()) + timedelta(days=6)


def bucket_for_due_at(due_at, *, now):
    """Return ``(bucket, pilne)`` for a dated item, per the OPS-002 rule."""

    if due_at < now:
        return OperationsInboxBucket.PRZETERMINOWANE, True
    today = timezone.localdate(now)
    due_date = timezone.localdate(due_at)
    if due_date == today:
        bucket = OperationsInboxBucket.DZIS
    elif due_date <= _current_week_end(now):
        bucket = OperationsInboxBucket.W_TYM_TYGODNIU
    else:
        bucket = OperationsInboxBucket.POZNIEJ
    pilne = due_at - now <= timedelta(hours=24)
    return bucket, pilne


def _person(user):
    if user is None:
        return None
    name = f"{user.first_name} {user.last_name}".strip() or user.email
    return {"uuid": user.uuid, "name": name}


def _owner(instructor_membership):
    if instructor_membership is None:
        return None
    person = _person(instructor_membership.user)
    return {"membershipUuid": person["uuid"], "name": person["name"]}


def _build_item(
    *,
    event_type,
    bucket,
    pilne,
    due_at,
    state_since,
    title,
    subject_type,
    subject_uuid,
    student,
    instructor,
    owner,
):
    return {
        "id": f"{event_type}:{subject_uuid}",
        "eventType": event_type,
        "bucket": bucket,
        "pilne": pilne,
        "dueAt": due_at,
        "stateSince": state_since,
        "title": title,
        "subjectType": subject_type,
        "subjectUuid": subject_uuid,
        "student": student,
        "instructor": instructor,
        "owner": owner,
    }


def _documentation_entry_item(entry, *, event_type, title, now):
    due_at = entry.ended_at + timedelta(hours=entry.school.documentation_reminder_hours)
    level = entry_due_level(entry, now=now)
    if level == LessonDocumentationReminderLevel.MANAGER_ESCALATION:
        bucket, pilne = OperationsInboxBucket.PRZETERMINOWANE, True
    elif level == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE:
        bucket, pilne = OperationsInboxBucket.DZIS, True
    else:
        in_week = timezone.localdate(due_at) <= _current_week_end(now)
        bucket = OperationsInboxBucket.W_TYM_TYGODNIU if in_week else OperationsInboxBucket.POZNIEJ
        pilne = False

    instructor_membership = entry.lesson.instructor if entry.lesson_id else None
    student_user = entry.enrollment.user if entry.enrollment_id else None
    return _build_item(
        event_type=event_type,
        bucket=bucket,
        pilne=pilne,
        due_at=due_at,
        state_since=entry.ended_at,
        title=title,
        subject_type="lesson_official_entry",
        subject_uuid=entry.uuid,
        student=_person(student_user),
        instructor=_person(instructor_membership.user) if instructor_membership else None,
        owner=_owner(instructor_membership),
    )


def _has_documentation_permission(membership):
    return has_any_work_permission(
        membership.permissions or {}, LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS
    )


def _outstanding_entries_for(membership, *, status, now):
    return (
        outstanding_official_entries(now=now)
        .filter(school=membership.school, status=status)
        .select_related("lesson__instructor__user", "enrollment__user")
    )


def _lesson_documentation_missing_items(membership, *, now):
    entries = _outstanding_entries_for(membership, status=LessonOfficialEntryStatus.DRAFT, now=now)
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING,
            title="Brak dokumentacji jazdy",
            now=now,
        )
        for entry in entries
    ]


def _lesson_signature_missing_items(membership, *, now):
    entries = _outstanding_entries_for(
        membership, status=LessonOfficialEntryStatus.COMPLETED, now=now
    )
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_SIGNATURE_MISSING,
            title="Brak podpisu dokumentacji",
            now=now,
        )
        for entry in entries
    ]


PROVIDERS = {
    OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING: (
        _has_documentation_permission,
        _lesson_documentation_missing_items,
    ),
    OperationsInboxEventType.LESSON_SIGNATURE_MISSING: (
        _has_documentation_permission,
        _lesson_signature_missing_items,
    ),
}


def _build_counts(items):
    return {
        "byBucket": dict(Counter(item["bucket"] for item in items)),
        "byType": dict(Counter(item["eventType"] for item in items)),
        "total": len(items),
    }


def build_school_operations_inbox(membership):
    """Build the operations inbox read model for one staff membership.

    Types the membership lacks permission for are omitted entirely -- no
    error, no partial item. Counts are computed from the same final item
    list the caller receives, so filters/counts never drift apart.
    """

    now = timezone.now()
    items = []
    for permission_check, provider in PROVIDERS.values():
        if not permission_check(membership):
            continue
        items.extend(provider(membership, now=now))

    return {"items": items, "counts": _build_counts(items)}
