"""Read model for the school operational inbox: one item shape, one bucket engine.

No provider invents its own window, and every one re-queries live state, so a cause that was dealt with disappears on its own and there is no resolved flag to keep.
"""

from __future__ import annotations

from collections import Counter
from datetime import UTC, datetime

from django.utils import timezone

from ..capabilities import has_capability
from ..models import OperationsInboxBucket, OperationsInboxEventType
from .operations_inbox_expiries import (
    _exam_upcoming_items,
    _has_exam_permission,
    _has_staff_permission,
    _has_student_permission,
    _has_vehicle_permission,
    _staff_certificate_expiring_items,
    _student_medical_certificate_expiring_items,
    _vehicle_document_expiring_items,
)
from .operations_inbox_lessons import (
    _has_documentation_permission,
    _has_instructor_proposal_permission,
    _has_school_lesson_permission,
    _instructor_proposal_pending_items,
    _lesson_amendment_pending_items,
    _lesson_documentation_missing_items,
    _lesson_requires_settlement_items,
    _lesson_signature_missing_items,
    _student_waiting_for_instructor_items,
    _student_without_first_lesson_items,
)
from .operations_inbox_office import (
    _has_join_request_permission,
    _has_payment_overdue_permission,
    _has_service_order_permission,
    _payment_overdue_items,
    _service_order_awaiting_fulfillment_items,
    _staff_join_request_pending_items,
)

PROVIDERS = {
    OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING: (
        _has_documentation_permission,
        _lesson_documentation_missing_items,
    ),
    OperationsInboxEventType.LESSON_SIGNATURE_MISSING: (
        _has_documentation_permission,
        _lesson_signature_missing_items,
    ),
    OperationsInboxEventType.LESSON_AMENDMENT_PENDING: (
        _has_documentation_permission,
        _lesson_amendment_pending_items,
    ),
    OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR: (
        _has_instructor_proposal_permission,
        _student_waiting_for_instructor_items,
    ),
    OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON: (
        _has_school_lesson_permission,
        _student_without_first_lesson_items,
    ),
    OperationsInboxEventType.INSTRUCTOR_PROPOSAL_PENDING: (
        _has_instructor_proposal_permission,
        _instructor_proposal_pending_items,
    ),
    OperationsInboxEventType.LESSON_REQUIRES_SETTLEMENT: (
        _has_school_lesson_permission,
        _lesson_requires_settlement_items,
    ),
    OperationsInboxEventType.EXAM_UPCOMING: (
        _has_exam_permission,
        _exam_upcoming_items,
    ),
    OperationsInboxEventType.VEHICLE_DOCUMENT_EXPIRING: (
        _has_vehicle_permission,
        _vehicle_document_expiring_items,
    ),
    OperationsInboxEventType.STAFF_CERTIFICATE_EXPIRING: (
        _has_staff_permission,
        _staff_certificate_expiring_items,
    ),
    OperationsInboxEventType.STUDENT_MEDICAL_CERTIFICATE_EXPIRING: (
        _has_student_permission,
        _student_medical_certificate_expiring_items,
    ),
    OperationsInboxEventType.SERVICE_ORDER_AWAITING_FULFILLMENT: (
        _has_service_order_permission,
        _service_order_awaiting_fulfillment_items,
    ),
    OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING: (
        _has_join_request_permission,
        _staff_join_request_pending_items,
    ),
    OperationsInboxEventType.PAYMENT_OVERDUE: (
        _has_payment_overdue_permission,
        _payment_overdue_items,
    ),
}


_BUCKET_ORDER = {
    OperationsInboxBucket.OVERDUE: 0,
    OperationsInboxBucket.TODAY: 1,
    OperationsInboxBucket.THIS_WEEK: 2,
    OperationsInboxBucket.LATER: 3,
}
_UNDATED_PLACEHOLDER = datetime.min.replace(tzinfo=UTC)


def _ordering_key(item):
    """Most pressing first: bucket, then urgency, then the due date itself.

    An undated item sorts last inside its bucket, because there is no date to act on.
    """
    due_at = item["dueAt"]
    return (
        _BUCKET_ORDER.get(item["bucket"], len(_BUCKET_ORDER)),
        0 if item["urgent"] else 1,
        due_at is None,
        due_at or _UNDATED_PLACEHOLDER,
        item["id"],
    )


def _build_counts(items):
    """Counts per bucket and per event type, plus the cross-cutting urgent one.

    Values in a list rather than dictionary keys, because the client camel-cases every key and a lookup by the enum value would then read zero.
    """
    bucket_counter = Counter(item["bucket"] for item in items)
    type_counter = Counter(item["eventType"] for item in items)
    return {
        "byBucket": [
            {"bucket": bucket, "count": count} for bucket, count in bucket_counter.items()
        ],
        "byType": [
            {
                "eventType": event_type,
                "label": OperationsInboxEventType(event_type).label,
                "count": count,
            }
            for event_type, count in type_counter.items()
        ],
        "urgent": sum(1 for item in items if item["urgent"]),
        "total": len(items),
    }


def build_school_operations_inbox(membership, *, bucket=None, event_type=None, urgent_only=False):
    """Build the operations inbox read model for one staff membership.

    The filters narrow ``items`` while ``counts`` stay unfiltered, because they label the filter controls and a count shrinking with its own filter would say there is nothing left to look at.
    """

    now = timezone.now()
    items = []
    for permission_check, provider in PROVIDERS.values():
        if not permission_check(membership):
            continue
        items.extend(provider(membership, now=now))

    items.sort(key=_ordering_key)
    counts = _build_counts(items)

    if bucket is not None:
        items = [item for item in items if item["bucket"] == bucket]
    if event_type is not None:
        items = [item for item in items if item["eventType"] == event_type]
    if urgent_only:
        items = [item for item in items if item["urgent"]]

    # Per bucket after the filters and before paging: what a bucket's heading says it holds.
    return {
        "items": items,
        "counts": counts,
        "totalCount": len(items),
        "totalByBucket": _build_counts(items)["byBucket"],
    }


def count_school_operations_inbox(membership):
    """The inbox's own total and overdue count, for the hub tile that previews it.

    None for a reader the inbox endpoint refuses: a number would show what the endpoint keeps from them.
    """
    if not has_capability(membership, "staff:view"):
        return {"operationsInboxCount": None, "operationsInboxOverdueCount": None}
    counts = build_school_operations_inbox(membership)["counts"]
    overdue = next(
        (
            entry["count"]
            for entry in counts["byBucket"]
            if entry["bucket"] == OperationsInboxBucket.OVERDUE
        ),
        0,
    )
    return {"operationsInboxCount": counts["total"], "operationsInboxOverdueCount": overdue}
