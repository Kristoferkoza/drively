from django.db.models import F, Q
from django.db.models.functions import Coalesce

from apps.common.search import filter_by_words

from ..models import (
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)
from .branch_scope import apply_branch_scope_or_unfiled


def awaiting_fulfillment_q():
    """Paid and not yet delivered: the inbox and the orders tab count this."""
    return Q(
        status=SchoolServiceOrderStatus.PAID,
        fulfillment_status__in=(
            SchoolServiceOrderFulfillmentStatus.PENDING,
            SchoolServiceOrderFulfillmentStatus.IN_PROGRESS,
        ),
    )


_ORDER_FILTERS = (
    ("status", "status"),
    ("fulfillmentStatus", "fulfillment_status"),
    ("serviceType", "service_type"),
    ("fulfillmentType", "fulfillment_type"),
)


def get_user_driving_hour_balances(user):
    """The hour packages one person holds, grouped by the school that sold them."""

    return (
        DrivingHourBalance.objects.filter(user=user)
        .select_related("school", "service", "service_order", "category")
        .prefetch_related("service__categories")
        .order_by("school__name", "service__name", "-created_at")
    )


def get_active_school_hour_balances(school):
    """The packages a school may still book a lesson against."""

    return DrivingHourBalance.objects.select_related("user").filter(
        school=school, status=DrivingHourBalanceStatus.ACTIVE
    )


def get_scoped_active_hour_balances(membership):
    """The packages ``membership`` may book a lesson against.

    A balance reaches as far as the order it came from, and an order nobody filed (a learner's own purchase) is the whole school's.
    """

    return apply_branch_scope_or_unfiled(
        get_active_school_hour_balances(membership.school),
        membership,
        branch_field="service_order__branch",
    )


def get_user_service_orders(user):
    """One person's orders for extra services, the most recently paid first."""

    return (
        SchoolServiceOrder.objects.filter(user=user)
        .select_related("school", "service", "driving_hour_balance")
        .order_by("-paid_at", "-created_at")
    )


def _purchased_at():
    # The date a list shows as the purchase: the payment's, or the order's own when it was never paid.
    return Coalesce("paid_at", "created_at")


# What a column header of the school's order list sorts by, keyed by its `sortBy` value.
_ORDER_SORT_EXPRESSIONS = {
    "purchased": _purchased_at,
    "amount": lambda: F("total_amount"),
}


def filter_service_orders(orders, query, search_fields):
    """Narrow orders already scoped to their reader by the list's filters and search words."""

    for param, field in _ORDER_FILTERS:
        if value := query.get(param):
            orders = orders.filter(**{field: value.upper()})
    if query.get("dateFrom") or query.get("dateTo"):
        orders = orders.alias(purchased_at=_purchased_at())
        if date_from := query.get("dateFrom"):
            orders = orders.filter(purchased_at__date__gte=date_from)
        if date_to := query.get("dateTo"):
            orders = orders.filter(purchased_at__date__lte=date_to)
    return filter_by_words(orders, query.get("q"), search_fields)


def order_school_service_orders(orders, sort_by):
    """The school's order list in a `<key>-asc` or `<key>-desc` order, the newest purchase first by default.

    Every order ends on the primary key, so two orders bought at the same moment cannot swap between pages.
    """
    name, _, direction = (sort_by or "").rpartition("-")
    if name not in _ORDER_SORT_EXPRESSIONS or direction not in ("asc", "desc"):
        name, direction = "purchased", "desc"
    expression = _ORDER_SORT_EXPRESSIONS[name]()
    if direction == "desc":
        return orders.order_by(expression.desc(), "-pk")
    return orders.order_by(expression.asc(), "pk")


def get_school_service_orders(membership):
    """The orders ``membership`` may read and fulfil."""
    return apply_branch_scope_or_unfiled(
        SchoolServiceOrder.objects.filter(school=membership.school), membership
    )


def get_school_service_order_details(membership):
    """The orders ``membership`` may read, with everything the list and the single-order route name."""
    return get_school_service_orders(membership).select_related(
        "user", "school", "service", "driving_hour_balance"
    )


def get_user_service_order_details(user):
    """One order of one person, with everything its detail response names."""

    return SchoolServiceOrder.objects.filter(user=user).select_related(
        "school",
        "service",
        "driving_hour_balance",
    )
