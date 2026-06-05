"""Announcement payload builders for selector-level aggregates."""

from .users import get_user_display_name


def build_school_announcement_item(announcement):
    return {
        "uuid": announcement.uuid,
        "title": announcement.title,
        "content": announcement.content,
        "date": announcement.published_at,
        "pinned": announcement.pinned,
        "visibility": announcement.visibility,
        "authorName": (
            get_user_display_name(announcement.author)
            if announcement.author_id
            else "Nieznany autor"
        ),
        "editedAt": announcement.edited_at,
        "preview": announcement.content[:180],
    }


def build_school_announcement_items(announcements):
    return [build_school_announcement_item(announcement) for announcement in announcements]
