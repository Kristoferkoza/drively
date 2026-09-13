from ..models import ContentReport


def get_content_reports():
    """The moderation queue, with what each row names beside it.

    Platform-wide on purpose: the moderator resolving a report is Drively staff with no school membership, so a tenant floor here would empty the queue.
    """

    return ContentReport.objects.select_related("reporter", "resolved_by", "content_type")
