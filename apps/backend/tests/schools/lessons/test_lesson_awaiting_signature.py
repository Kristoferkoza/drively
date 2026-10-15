"""A lesson row says its card awaits a signature by the rule of the "Do uzupełnienia" list."""

import pytest

from apps.schools.models import LessonOfficialEntryStatus
from apps.schools.selectors.lessons import get_driving_lesson_queryset
from apps.schools.serializers.lessons import DrivingLessonSerializer
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db


def _awaits_signature(lesson_id):
    lesson = get_driving_lesson_queryset().get(pk=lesson_id)
    return DrivingLessonSerializer().get_awaitingSignature(lesson)


@pytest.mark.parametrize(
    ("status", "awaiting"),
    [
        (LessonOfficialEntryStatus.DRAFT, True),
        (LessonOfficialEntryStatus.COMPLETED, True),
        (LessonOfficialEntryStatus.SIGNED, False),
        (LessonOfficialEntryStatus.LOCKED, False),
    ],
    ids=["draft", "completed", "signed", "locked"],
)
def test_a_completed_lesson_awaits_signature_while_its_card_is_outstanding(status, awaiting):
    entry = LessonOfficialEntryFactory(status=status)

    assert _awaits_signature(entry.lesson_id) is awaiting


def test_a_school_without_the_documentation_workflow_asks_for_no_signature():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.COMPLETED)
    entry.school.documentation_workflow_enabled = False
    entry.school.save()

    assert _awaits_signature(entry.lesson_id) is False


def test_a_completed_lesson_without_a_card_awaits_no_signature():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.COMPLETED)
    lesson_id = entry.lesson_id
    entry.delete()

    assert _awaits_signature(lesson_id) is False
