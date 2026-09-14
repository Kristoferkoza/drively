"""How a lesson reads to a person, shared by the serializers that show one.

The field lists stay declared on each serializer rather than inherited, the documentation payload being narrower than the panel one and worth reading without subtracting one class from another.
"""

from django.utils import timezone

from ..models import SchoolVehicleStatus
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name


class LessonDisplayFieldsMixin:
    """Getters for the lesson fields both payloads carry.

    The matching `SerializerMethodField`s are declared on the serializer, this supplies their bodies.
    """

    def _local_start(self, lesson):
        return timezone.localtime(lesson.starts_at)

    def _local_end(self, lesson):
        return timezone.localtime(lesson.ends_at)

    def get_status(self, lesson) -> str:
        return lesson.status.lower()

    def get_date(self, lesson) -> str:
        return self._local_start(lesson).date().isoformat()

    def get_startTime(self, lesson) -> str:
        return self._local_start(lesson).strftime("%H:%M:%S")

    def get_endTime(self, lesson) -> str:
        return self._local_end(lesson).strftime("%H:%M:%S")

    def get_studentName(self, lesson) -> str:
        student = lesson.get_student()
        if student is None:
            return "Kursant nieprzypisany"
        return get_user_display_name(student)

    def get_instructorName(self, lesson) -> str:
        if lesson.instructor_id:
            return get_user_display_name(lesson.instructor.user)
        if lesson.enrollment_id:
            return lesson.enrollment.instructor_name or "Instruktor nieprzypisany"
        return "Instruktor nieprzypisany"

    def get_vehicleName(self, lesson) -> str:
        if lesson.vehicle_id:
            return get_vehicle_display_name(lesson.vehicle)
        return "Pojazd nieprzypisany"

    def get_vehicleUnavailable(self, lesson) -> bool:
        """Whether the assigned vehicle can no longer be used.

        A vehicle can go into service or be retired after a lesson is booked on it, and the lesson itself is never touched by that.
        """
        return bool(lesson.vehicle_id and lesson.vehicle.status != SchoolVehicleStatus.ACTIVE)
