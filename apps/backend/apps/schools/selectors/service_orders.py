from django.db.models import Q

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


def filter_service_orders(orders, query, search_fields):
    """Narrow orders already scoped to their reader by the list's filters and search words."""

    for param, field in _ORDER_FILTERS:
        if value := query.get(param):
            orders = orders.filter(**{field: value.upper()})
    return filter_by_words(orders, query.get("q"), search_fields)


def get_user_service_order_details(user):
    """One order of one person, with everything its detail response names."""

    return SchoolServiceOrder.objects.filter(user=user).select_related(
        "school",
        "service",
        "driving_hour_balance",
    )
