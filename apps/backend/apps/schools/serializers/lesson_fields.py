"""How a lesson reads to a person, shared by the serializers that show one.

The panel serializer and the documentation serializer answer the same questions
about a lesson (when, who, which car) and used to answer them in two identical
copies. The field lists stay declared on each serializer rather than inherited:
the documentation payload is deliberately narrower than the panel one, and a
reader should see what it sends without having to subtract one class from
another.
"""

from django.utils import timezone

from ..models import SchoolVehicleStatus
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name


class LessonDisplayFieldsMixin:
    """Getters for the lesson fields both payloads carry.

    Declare the matching `SerializerMethodField`s on the serializer; this only
    supplies their bodies.
    """

    def _local_start(self, lesson):
        return timezone.localtime(lesson.starts_at)

    def _local_end(self, lesson):
        return timezone.localtime(lesson.ends_at)

    def get_status(self, lesson):
        return lesson.status.lower()

    def get_date(self, lesson):
        return self._local_start(lesson).date().isoformat()

    def get_startTime(self, lesson):
        return self._local_start(lesson).strftime("%H:%M:%S")

    def get_endTime(self, lesson):
        return self._local_end(lesson).strftime("%H:%M:%S")

    def get_studentName(self, lesson):
        student = lesson.get_student()
        if student is None:
            return "Kursant nieprzypisany"
        return get_user_display_name(student)

    def get_instructorName(self, lesson):
        if lesson.instructor_id:
            return get_user_display_name(lesson.instructor.user)
        if lesson.enrollment_id:
            return lesson.enrollment.instructor_name or "Instruktor nieprzypisany"
        return "Instruktor nieprzypisany"

    def get_vehicleName(self, lesson):
        if lesson.vehicle_id:
            return get_vehicle_display_name(lesson.vehicle)
        return "Pojazd nieprzypisany"

    def get_vehicleUnavailable(self, lesson):
        """Whether the assigned vehicle can no longer be used (QA-WEB-071).

        A vehicle's status can change to service or retired after a lesson was
        already booked on it; the lesson itself is never touched by that
        transition, so this flags it for whoever is looking at the lesson
        list, since nothing else does.
        """
        return bool(lesson.vehicle_id and lesson.vehicle.status != SchoolVehicleStatus.ACTIVE)
