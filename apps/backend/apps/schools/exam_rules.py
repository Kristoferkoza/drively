"""When an exam result may be recorded, with no dependency on the services."""

from django.utils import timezone


def exam_result_can_be_recorded(scheduled_at) -> bool:
    return scheduled_at is not None and scheduled_at <= timezone.now()
