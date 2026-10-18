from __future__ import annotations

from datetime import datetime, time, timedelta

from django.utils import timezone

from ..models import OperationsInboxBucket, OperationsInboxEventType
from ..presenters.users import get_user_display_name

# A case whose only date is when it began gets this long before it is late;
# dated from that moment alone, it was overdue the instant it appeared.
HANDLING_TIME = {
    OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON: timedelta(days=3),
    OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR: timedelta(days=2),
    OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING: timedelta(days=2),
    OperationsInboxEventType.LESSON_AMENDMENT_PENDING: timedelta(days=2),
}


def handling_due_at(event_type, started_at):
    return started_at + HANDLING_TIME[event_type] if started_at else None


def _current_week_end(now):
    today = timezone.localdate(now)
    return today - timedelta(days=today.weekday()) + timedelta(days=6)


def bucket_for_due_at(due_at, *, now):
    """Return ``(bucket, urgent)`` for a dated item."""

    if due_at < now:
        return OperationsInboxBucket.OVERDUE, True
    today = timezone.localdate(now)
    due_date = timezone.localdate(due_at)
    if due_date == today:
        bucket = OperationsInboxBucket.TODAY
    elif due_date <= _current_week_end(now):
        bucket = OperationsInboxBucket.THIS_WEEK
    else:
        bucket = OperationsInboxBucket.LATER
    urgent = due_at - now <= timedelta(hours=24)
    return bucket, urgent


def _person(user):
    if user is None:
        return None
    name = get_user_display_name(user)
    return {"uuid": user.uuid, "name": name}


def _owner(instructor_membership):
    if instructor_membership is None:
        return None
    person = _person(instructor_membership.user)
    return {"membershipUuid": person["uuid"], "name": person["name"]}


def _vehicle(vehicle):
    """Identify the vehicle a document-expiry item is about.

    A vehicle has no responsible staff member to ride in, so without this two due on one date are two identical rows.
    """
    return {
        "uuid": vehicle.uuid,
        "brand": vehicle.brand,
        "model": vehicle.model,
        "registrationNumber": vehicle.registration_number,
    }


def _build_item(
    *,
    event_type,
    bucket,
    urgent,
    due_at,
    state_since,
    title,
    subject_type,
    subject_uuid,
    student,
    instructor,
    owner,
    enrollment_uuid=None,
    vehicle=None,
    lesson_uuid=None,
    due_date_only=False,
):
    return {
        "id": f"{event_type}:{subject_uuid}",
        "eventType": event_type,
        "bucket": bucket,
        "urgent": urgent,
        "dueAt": due_at,
        # The due moment was built from a calendar date, so its hour is midnight, not a time to show.
        "dueDateOnly": due_date_only,
        "stateSince": state_since,
        "title": title,
        "subjectType": subject_type,
        "subjectUuid": subject_uuid,
        # Every write here is addressed through the enrolment, so an item without
        # one can be opened but never acted on, and a client needs to know that.
        "enrollmentUuid": enrollment_uuid,
        "student": student,
        "instructor": instructor,
        "owner": owner,
        # Present only on VEHICLE_DOCUMENT_EXPIRING, where the subject is a
        # vehicle rather than a person.
        "vehicle": vehicle,
        # On documentation items, whose subject is the entry: the lesson's
        # documentation page is where that entry is completed.
        "lessonUuid": lesson_uuid,
    }


def _date_to_due_at(value):
    return timezone.make_aware(datetime.combine(value, time.min))
