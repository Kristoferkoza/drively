"""Inbox items for the school's office: a paid service, a join request, an overdue instalment."""

from __future__ import annotations

from django.db.models import Exists, OuterRef
from django.utils import timezone

from ..capabilities import has_capability
from ..models import CourseEnrollment, CourseInstallment, OperationsInboxEventType
from ..presenters.users import get_user_display_name
from ..services.service_orders import get_school_service_orders
from .analytics_scope import enrollment_reach
from .course_settlement import get_course_settlement
from .installments import installment_is_overdue, overdue_installment_q
from .operations_inbox_items import (
    _build_item,
    _date_to_due_at,
    _person,
    bucket_for_due_at,
    handling_due_at,
)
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


def _has_payment_overdue_permission(membership):
    return has_capability(membership, "finances:view")


def _payment_overdue_items(membership, *, now):
    """A course with an unpaid instalment past its date; it is late from the oldest one."""
    today = timezone.localdate(now)
    overdue = CourseInstallment.objects.filter(
        overdue_installment_q(today), enrollment=OuterRef("pk")
    )
    enrollments = (
        CourseEnrollment.objects.filter(id__in=enrollment_reach(membership))
        .filter(Exists(overdue))
        .select_related("user", "payment")
        .prefetch_related("installments")
    )
    items = []
    for enrollment in enrollments:
        installments = list(enrollment.installments.all())
        oldest = min(item.due_on for item in installments if installment_is_overdue(item, today))
        due_at = _date_to_due_at(oldest)
        bucket, urgent = bucket_for_due_at(due_at, now=now)
        settlement = get_course_settlement(enrollment, today=today, installments=installments)
        items.append(
            _build_item(
                event_type=OperationsInboxEventType.PAYMENT_OVERDUE,
                bucket=bucket,
                urgent=urgent,
                due_at=due_at,
                due_date_only=True,
                state_since=due_at,
                title=f"Zaległa płatność: {settlement['overdue']} zł",
                subject_type="course_enrollment",
                subject_uuid=enrollment.uuid,
                enrollment_uuid=enrollment.uuid,
                student=_person(enrollment.user),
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
        due_at = handling_due_at(
            OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING, join_request.requested_at
        )
        bucket, urgent = bucket_for_due_at(due_at, now=now)
        items.append(
            _build_item(
                event_type=OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING,
                bucket=bucket,
                urgent=urgent,
                due_at=due_at,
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
