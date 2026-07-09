from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.users.models import User


def create_practical_exam_results(school, *, passed: int, failed: int):
    category = LicenseCategory.objects.get(code="B")
    for index, status in enumerate(
        [CourseExamStatus.PASSED] * passed + [CourseExamStatus.FAILED] * failed,
        start=1,
    ):
        student = User.objects.create_user(
            email=f"{school.uuid}-result-{index}@example.com",
            password="testpass123",
        )
        enrollment = CourseEnrollment.objects.create(
            user=student,
            school=school,
            category=category.code,
            course_label="Kurs B",
            status="INACTIVE",
            started_at=timezone.datetime(2025, 1, 1).date(),
        )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            scheduled_at=timezone.now(),
            practice_passed=status == CourseExamStatus.PASSED,
        )
