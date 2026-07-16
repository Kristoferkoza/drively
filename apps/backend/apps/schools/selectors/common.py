from datetime import date, datetime, time, timedelta

from django.utils import timezone

from apps.users.models import UserNotificationPreferences

from ..models import SchoolStaffMembership, SchoolStaffMembershipStatus


def get_user_learning_hidden(user) -> bool:
    preferences = UserNotificationPreferences.objects.filter(user=user).first()
    if preferences is None:
        return False  # default: learning section visible
    return not preferences.show_learning_section


def get_active_staff_memberships(user):
    return (
        SchoolStaffMembership.objects.filter(
            user=user,
            status=SchoolStaffMembershipStatus.ACTIVE,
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
        return date.fromisoformat(value)
    except ValueError:
        return None
