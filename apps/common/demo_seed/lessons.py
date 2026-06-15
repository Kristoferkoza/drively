from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)


def pick_vehicle(*, school, category):
    return (
        SchoolVehicle.objects.filter(
            school=school,
            license_category=category,
            status=SchoolVehicleStatus.ACTIVE,
            is_active=True,
        )
        .order_by("brand", "model", "id")
        .first()
    )


def create_demo_lessons(
    *,
    student_b_enrollment,
    student_a_enrollment,
    enrolled_b_enrollment,
    passed_b_enrollment,
    student_membership,
    manager_membership,
    instructor_membership,
    now,
):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")

    b_vehicle = pick_vehicle(school=student_b_enrollment.school, category=category_b)
    a_vehicle = pick_vehicle(school=student_a_enrollment.school, category=category_a)

    demo_lessons = [
        {
            "enrollment": student_b_enrollment,
            "instructor": instructor_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=2, hours=3),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_b_enrollment,
            "instructor": instructor_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=3, hours=2),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrolled_b_enrollment,
            "instructor": instructor_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=4),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrolled_b_enrollment,
            "instructor": student_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=5, hours=1),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Kursant poprosił o zmianę terminu.",
        },
        {
            "enrollment": student_a_enrollment,
            "instructor": student_membership,
            "vehicle": a_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=70),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_a_enrollment,
            "instructor": student_membership,
            "vehicle": a_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=65),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Złe warunki pogodowe.",
        },
        {
            "enrollment": passed_b_enrollment,
            "instructor": manager_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=1, hours=2),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": passed_b_enrollment,
            "instructor": manager_membership,
            "vehicle": b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=2, hours=5),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
    ]

    for item in demo_lessons:
        starts_at = item["starts_at"].replace(second=0, microsecond=0)
        DrivingLesson.objects.update_or_create(
            enrollment=item["enrollment"],
            starts_at=starts_at,
            defaults={
                "school": item["enrollment"].school,
                "instructor": item["instructor"],
                "vehicle": item["vehicle"],
                "category": item["category"],
                "status": item["status"],
                "ends_at": starts_at + timedelta(minutes=90),
                "practice_units": item["practice_units"],
                "cancellation_reason": item.get("cancellation_reason", ""),
                "completed_at": starts_at + timedelta(minutes=90)
                if item["status"] == DrivingLessonStatus.COMPLETED
                else None,
            },
        )

    for enrollment in [
        student_b_enrollment,
        student_a_enrollment,
        enrolled_b_enrollment,
        passed_b_enrollment,
    ]:
        next_lesson = (
            enrollment.driving_lessons.filter(
                status=DrivingLessonStatus.SCHEDULED,
                starts_at__gt=now,
            )
            .order_by("starts_at")
            .first()
        )
        last_lesson = (
            enrollment.driving_lessons.filter(status=DrivingLessonStatus.COMPLETED)
            .order_by("-starts_at")
            .first()
        )
        enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
        enrollment.last_lesson_at = last_lesson.starts_at if last_lesson else None
        enrollment.save(update_fields=["next_lesson_at", "last_lesson_at", "updated_at"])
