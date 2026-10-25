import pytest

from apps.schools.serializers.calendar import SchoolCalendarEventSerializer
from apps.schools.serializers.my_course_lessons import MyCourseCalendarEventSerializer
from apps.schools.serializers.user_calendar import UserCalendarEventSerializer

SHARED_FIELDS = [
    "type",
    "uuid",
    "date",
    "startsAt",
    "endsAt",
    "startTime",
    "endTime",
    "durationMinutes",
    "title",
    "subtitle",
    "status",
    "statusLabel",
    "tone",
    "note",
    "isBlocking",
    "source",
    "instructorUuid",
    "instructorName",
]


@pytest.mark.parametrize(
    ("serializer_class", "own_fields"),
    [
        (
            SchoolCalendarEventSerializer,
            [
                "studentName",
                "vehicleName",
                "category",
                "courseEnrollmentUuid",
                "drivingHourBalanceUuid",
                "canComplete",
            ],
        ),
        (
            MyCourseCalendarEventSerializer,
            [
                "vehicleName",
                "category",
                "durationPracticeUnits",
                "isOwnLesson",
                "proposalActionable",
                "canReschedule",
                "canCancel",
                "cancellationCost",
                "freeChangeDeadlineAt",
                "bookableSlotUuid",
                "vehicleUuid",
                "canReserve",
            ],
        ),
        (
            UserCalendarEventSerializer,
            [
                "schoolUuid",
                "schoolName",
                "roleLabel",
                "sourceLabel",
                "manageable",
                "sourceContextKind",
                "sourceContextUuid",
            ],
        ),
    ],
)
def test_calendar_event_keeps_its_fields_in_order(serializer_class, own_fields):
    assert list(serializer_class().fields) == SHARED_FIELDS + own_fields
