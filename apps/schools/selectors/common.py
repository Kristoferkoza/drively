from datetime import datetime, time, timedelta

from django.utils import timezone

from apps.users.models import UserNotificationPreferences

from ..models import SchoolStaffMembership


def get_user_learning_hidden(user) -> bool:
    preferences, _ = UserNotificationPreferences.objects.get_or_create(user=user)
    return not preferences.show_learning_section


def get_active_staff_memberships(user):
    return (
        SchoolStaffMembership.objects.filter(
            user=user,
            is_active=True,
            school__is_active=True,
        )
        .select_related("school")
        .order_by("school__name", "school__city")
    )


def get_local_day_bounds(day):
    timezone_obj = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), timezone_obj)
    end = start + timedelta(days=1)
    return start, end


def parse_date_query_param(request, name):
    value = request.query_params.get(name)
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return None


def get_positive_int_query_param(request, name, default, max_value=None):
    try:
        value = int(request.query_params.get(name, default))
    except (TypeError, ValueError):
        return default

    value = max(value, 0)
    if max_value is not None:
        value = min(value, max_value)
    return value
