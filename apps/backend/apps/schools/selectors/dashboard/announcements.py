"""Announcement-related dashboard selectors."""

from ...models import SchoolAnnouncement, SchoolAnnouncementVisibility
from ...presenters.announcements import build_school_announcement_items


def get_school_dashboard_announcements(school):
    announcements = (
        SchoolAnnouncement.objects.filter(
            school=school,
            visibility__in=[
                SchoolAnnouncementVisibility.STAFF,
                SchoolAnnouncementVisibility.PUBLIC,
            ],
        )
        .select_related("author")
        .order_by("-pinned", "-published_at", "-created_at")[:5]
    )
    return {
        "items": build_school_announcement_items(announcements),
    }
