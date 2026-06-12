class DriverZoneModerationSubmissionTagMixin:
    def get_tags(self, post):
        return [
            {"value": tag.slug, "label": tag.label} for tag in post.tags.all()
        ]
