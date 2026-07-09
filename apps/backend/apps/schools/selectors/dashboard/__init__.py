"""Dashboard selectors grouped by school panel area."""

from .announcements import get_school_dashboard_announcements
from .finances import get_school_dashboard_finances
from .lessons import can_view_dashboard_lessons, get_school_dashboard_lessons
from .payload import build_school_dashboard_payload
from .pricing import get_school_dashboard_pricing
from .reviews import empty_school_dashboard_reviews, get_school_dashboard_reviews
from .staff import get_school_dashboard_staff
from .students import get_school_dashboard_students
from .vehicles import get_school_dashboard_vehicles

__all__ = [
    "build_school_dashboard_payload",
    "can_view_dashboard_lessons",
    "empty_school_dashboard_reviews",
    "get_school_dashboard_announcements",
    "get_school_dashboard_finances",
    "get_school_dashboard_lessons",
    "get_school_dashboard_pricing",
    "get_school_dashboard_reviews",
    "get_school_dashboard_staff",
    "get_school_dashboard_students",
    "get_school_dashboard_vehicles",
]
