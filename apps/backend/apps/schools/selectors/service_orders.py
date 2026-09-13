from ..models import DrivingHourBalance, DrivingHourBalanceStatus, SchoolServiceOrder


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


def get_user_service_orders(user):
    """One person's orders for extra services, the most recently paid first."""

    return (
        SchoolServiceOrder.objects.filter(user=user)
        .select_related("school", "service", "driving_hour_balance")
        .order_by("-paid_at", "-created_at")
    )


def get_user_service_order_details(user):
    """One order of one person, with everything its detail response names."""

    return SchoolServiceOrder.objects.filter(user=user).select_related(
        "school",
        "service",
        "driving_hour_balance",
    )
