"""Inbox items for work the school owes after someone else acted: a paid service, a join request."""

from __future__ import annotations

from ..capabilities import has_capability
from ..models import OperationsInboxEventType
from ..presenters.users import get_user_display_name
from ..services.service_orders import get_school_service_orders
from .operations_inbox_items import _build_item, _person, bucket_for_due_at
from .service_orders import awaiting_fulfillment_q
from .staff import get_pending_school_join_requests


def _has_service_order_permission(membership):
    return has_capability(membership, "finances:view")


def _service_order_awaiting_fulfillment_items(membership, *, now):
    """A paid service nobody has delivered yet; its age runs from the payment."""
    orders = (
        get_school_service_orders(membership)
        .filter(awaiting_fulfillment_q())
        .select_related("user", "service")
    )
    items = []
    for order in orders:
        paid_at = order.paid_at or order.created_at
        bucket, urgent = bucket_for_due_at(paid_at, now=now)
        items.append(
            _build_item(
                event_type=OperationsInboxEventType.SERVICE_ORDER_AWAITING_FULFILLMENT,
                bucket=bucket,
                urgent=urgent,
                due_at=paid_at,
                state_since=paid_at,
                title=f"Usługa do realizacji: {order.service.name}",
                subject_type="school_service_order",
                subject_uuid=order.uuid,
                student=_person(order.user),
                instructor=None,
                owner=None,
            )
        )
    return items


def _has_join_request_permission(membership):
    return has_capability(membership, "staff:manage")


def _staff_join_request_pending_items(membership, *, now):
    """Somebody waits to join the staff; the wait runs from the request."""
    items = []
    for join_request in get_pending_school_join_requests(membership.school):
        bucket, urgent = bucket_for_due_at(join_request.requested_at, now=now)
        items.append(
            _build_item(
                event_type=OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING,
                bucket=bucket,
                urgent=urgent,
                due_at=join_request.requested_at,
                state_since=join_request.requested_at,
                title=f"Prośba o dołączenie do kadry: {get_user_display_name(join_request.user)}",
                subject_type="school_staff_join_request",
                subject_uuid=join_request.uuid,
                student=None,
                instructor=None,
                owner=None,
            )
        )
    return items
