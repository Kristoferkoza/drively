from rest_framework import serializers

from apps.schools.selectors.lesson_documentation import entry_due_level


class LessonDocumentationOutstandingSerializer(serializers.Serializer):
    lesson_uuid = serializers.UUIDField(source="lesson.uuid")
    # L26-DOC-05 s2: pozycja kolejki prowadzi do karty kursanta, więc niesie
    # uuid zapisu; jazdy z salda godzin nie mają zapisu, stąd null-safe.
    enrollment_uuid = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student_name_snapshot")
    instructor_name = serializers.CharField(source="instructor_name_snapshot")
    lesson_date = serializers.DateField()
    ended_at = serializers.DateTimeField()
    status = serializers.CharField()
    due_level = serializers.SerializerMethodField()

    def get_enrollment_uuid(self, entry):
        return entry.enrollment.uuid if entry.enrollment_id else None

    def get_due_level(self, entry):
        return entry_due_level(entry, now=self.context.get("now"))
