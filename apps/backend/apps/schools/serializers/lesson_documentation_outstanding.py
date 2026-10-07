from uuid import UUID

from rest_framework import serializers

from apps.schools.selectors.lesson_documentation import entry_awaits_learner, entry_due_level


class LessonDocumentationOutstandingSerializer(serializers.Serializer):
    lesson_uuid = serializers.UUIDField(source="lesson.uuid")
    # a queue item leads to the student's card, so it carries
    # the enrollment uuid; lessons paid from the hour balance have no
    # enrollment, hence null-safe.
    enrollment_uuid = serializers.SerializerMethodField()
    student_name = serializers.CharField(source="student_name_snapshot")
    instructor_name = serializers.CharField(source="instructor_name_snapshot")
    lesson_date = serializers.DateField()
    ended_at = serializers.DateTimeField()
    status = serializers.CharField()
    due_level = serializers.SerializerMethodField()
    waiting_on = serializers.SerializerMethodField()

    def get_enrollment_uuid(self, entry) -> UUID | None:
        return entry.enrollment.uuid if entry.enrollment_id else None

    def get_due_level(self, entry) -> str | None:
        return entry_due_level(entry, now=self.context.get("now"))

    def get_waiting_on(self, entry) -> str:
        return "STUDENT" if entry_awaits_learner(entry) else "INSTRUCTOR"
