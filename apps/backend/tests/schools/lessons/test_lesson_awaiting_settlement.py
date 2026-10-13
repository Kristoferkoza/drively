"""A lesson row says it awaits settlement by the rule of the "Do potwierdzenia" list."""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import DrivingLesson, DrivingLessonStatus
from apps.schools.serializers.lessons import DrivingLessonSerializer


@pytest.mark.parametrize(
    ("status", "ended_hours_ago", "awaiting"),
    [
        (DrivingLessonStatus.SCHEDULED, 2, True),
        (DrivingLessonStatus.SCHEDULED, -2, False),
        (DrivingLessonStatus.COMPLETED, 2, False),
    ],
    ids=["past-scheduled", "future-scheduled", "past-completed"],
)
def test_a_past_scheduled_lesson_awaits_settlement(status, ended_hours_ago, awaiting):
    lesson = DrivingLesson(status=status, ends_at=timezone.now() - timedelta(hours=ended_hours_ago))

    assert DrivingLessonSerializer().get_awaitingSettlement(lesson) is awaiting
