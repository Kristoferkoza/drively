"""When an exam result may be recorded, with no dependency on the services."""

from django.utils import timezone

from .models import CourseExamStatus


def exam_result_can_be_recorded(scheduled_at) -> bool:
    return scheduled_at is not None and scheduled_at <= timezone.now()


def can_record_exam_result(exam) -> bool:
    return exam.status != CourseExamStatus.CANCELLED and exam_result_can_be_recorded(
        exam.scheduled_at
    )
