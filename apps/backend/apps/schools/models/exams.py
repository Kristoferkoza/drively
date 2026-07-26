import uuid

from django.conf import settings
from django.db import models

from .choices import CourseExamKind, CourseExamStatus, CourseExamType


class CourseExam(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="exams",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="course_exams",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(
        max_length=20,
        choices=CourseExamKind.choices,
        default=CourseExamKind.INTERNAL,
    )
    type = models.CharField(
        max_length=20,
        choices=CourseExamType.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=CourseExamStatus.choices,
        default=CourseExamStatus.SCHEDULED,
    )
    scheduled_at = models.DateTimeField(null=True, blank=True)
    theory_points = models.PositiveSmallIntegerField(null=True, blank=True)
    practice_passed = models.BooleanField(null=True, blank=True)
    result_note = models.TextField(blank=True)
    # L26-EGZ-02: §§ 13 and 20-21 want the internal exam recorded as a sheet —
    # what was examined, how it went, and the signatures of the examiner and of
    # the person examined. The exam existed here as a flag and a score; these
    # fields are what turn it into a document. Electronic form is allowed.
    examiner = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="examined_course_exams",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    course_scope = models.TextField(blank=True)
    remarks = models.TextField(blank=True)
    examiner_signed_at = models.DateTimeField(null=True, blank=True)
    examiner_signed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="signed_exam_sheets_as_examiner",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    student_signed_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_course_exams",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="updated_course_exams",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("scheduled_at", "created_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(theory_points__isnull=True)
                    | (models.Q(theory_points__gte=0) & models.Q(theory_points__lte=74))
                ),
                name="course_exam_theory_points_range",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "kind", "type", "status"), name="course_exam_school_idx"
            ),
            models.Index(fields=("enrollment", "kind", "type"), name="course_exam_enroll_idx"),
            models.Index(fields=("scheduled_at",), name="course_exam_scheduled_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.enrollment} - {self.kind}/{self.type} ({self.status})"
