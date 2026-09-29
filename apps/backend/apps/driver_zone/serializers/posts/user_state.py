from typing import Any

from apps.driver_zone.choices import DriverZonePostKind


class DriverZonePostUserStateMixin:
    """What the reader has done with a post, answered from the view's context.

    Prefetched ids mean "this reader" and no ids mean the caller is not asking about one, which is what the moderation queues do.
    """

    context: dict[str, Any]

    def get_isSaved(self, post) -> bool:
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return False

        return post.pk in (self.context.get("saved_post_ids") or ())

    def get_isCompleted(self, post) -> bool:
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return False

        return post.pk in (self.context.get("completed_post_ids") or ())
