from ..models import SchoolAnnouncement
from ..models.choices import SchoolAnnouncementVisibility

# Everything a staff member may read. The enum has no third value, so this is
# the whole board rather than a subset, and it is named to stay that way.
STAFF_VISIBLE_ANNOUNCEMENTS = (
    SchoolAnnouncementVisibility.STAFF,
    SchoolAnnouncementVisibility.PUBLIC,
)


def get_school_announcements(school):
    """The board as the panel lists it: pinned first, then newest."""

    return (
        SchoolAnnouncement.objects.filter(
            school=school,
            visibility__in=STAFF_VISIBLE_ANNOUNCEMENTS,
        )
        .select_related("author")
        .order_by("-pinned", "-published_at", "-created_at")
    )


def get_school_announcement_for_write(school):
    """The rows a write may reach: an announcement carries no branch of its own."""

    return SchoolAnnouncement.objects.filter(school=school)
