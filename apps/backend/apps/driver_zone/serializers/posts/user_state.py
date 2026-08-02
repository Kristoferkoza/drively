from apps.driver_zone.choices import DriverZonePostKind


class DriverZonePostUserStateMixin:
    """What the reader has done with a post, answered from the view's context.

    Every one of these used to end in a per-post database query for the case
    where the context carried no prefetched ids but did carry an authenticated
    request. That case does not exist (L26-HYG-01): the three places that pass a
    context at all (`views/helpers._build_post_serializer_context` and the
    recommendations view) always pass all four id sets, and every other caller
    passes no context, so the request was absent and the neutral answer returned
    before any query ran. The fallbacks were an N+1 nobody could reach.

    What remains is the honest rule: prefetched ids mean "this reader", and no
    ids mean the caller is not asking about a reader at all, which is exactly
    what the moderation queues do.
    """

    def get_isReportedByMe(self, post):
        return post.pk in (self.context.get("reported_post_ids") or ())

    def get_isSaved(self, post):
        if post.kind not in (
            DriverZonePostKind.EDUCATIONAL_MATERIAL,
            DriverZonePostKind.JOB_OFFER,
        ):
            return False

        return post.pk in (self.context.get("saved_post_ids") or ())

    def get_isCompleted(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return False

        return post.pk in (self.context.get("completed_post_ids") or ())

    def get_myRating(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return None

        return (self.context.get("material_rating_values") or {}).get(post.pk)
