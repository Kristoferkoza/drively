from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)


def create_demo_lessons(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    perfect_vmax_enrollment,
    student_auto_membership,
    student_vmax_membership,
    manager_vmax_membership,
    instructor_auto_membership,
    now,
):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")

    auto_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_auto_enrollment.school,
        registration_number="WA 1001D",
        defaults={
            "license_category": category_b,
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "transmission": VehicleTransmission.MANUAL,
            "status": SchoolVehicleStatus.ACTIVE,
            "is_active": True,
        },
    )
    auto_backup_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_auto_enrollment.school,
        registration_number="WA 1002D",
        defaults={
            "license_category": category_b,
            "brand": "Hyundai",
            "model": "i20",
            "year": 2024,
            "transmission": VehicleTransmission.MANUAL,
            "status": SchoolVehicleStatus.ACTIVE,
            "is_active": True,
        },
    )
    vmax_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_vmax_enrollment.school,
        registration_number="WV 2001D",
        defaults={
            "license_category": category_a,
            "brand": "Yamaha",
            "model": "MT-07",
            "year": 2024,
            "transmission": VehicleTransmission.MANUAL,
            "status": SchoolVehicleStatus.ACTIVE,
            "is_active": True,
        },
    )
    vmax_car, _ = SchoolVehicle.objects.update_or_create(
        school=perfect_vmax_enrollment.school,
        registration_number="WV 2201D",
        defaults={
            "license_category": category_b,
            "brand": "Kia",
            "model": "Ceed",
            "year": 2025,
            "transmission": VehicleTransmission.MANUAL,
            "status": SchoolVehicleStatus.ACTIVE,
            "is_active": True,
        },
    )

    demo_lessons = [
        {
            "enrollment": student_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=2, hours=3),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=3, hours=2),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": fresh_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_backup_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=4),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": fresh_auto_enrollment,
            "instructor": student_auto_membership,
            "vehicle": auto_backup_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=5, hours=1),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Kursant poprosił o zmianę terminu.",
        },
        {
            "enrollment": student_vmax_enrollment,
            "instructor": student_vmax_membership,
            "vehicle": vmax_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=70),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_vmax_enrollment,
            "instructor": student_vmax_membership,
            "vehicle": vmax_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=65),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Złe warunki pogodowe.",
        },
        {
            "enrollment": perfect_vmax_enrollment,
            "instructor": manager_vmax_membership,
            "vehicle": vmax_car,
            "category": category_b,
            "starts_at": now - timedelta(days=1, hours=2),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": perfect_vmax_enrollment,
            "instructor": manager_vmax_membership,
            "vehicle": vmax_car,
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
        student_auto_enrollment,
        student_vmax_enrollment,
        fresh_auto_enrollment,
        perfect_vmax_enrollment,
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
        enrollment.save(
            update_fields=["next_lesson_at", "last_lesson_at", "updated_at"]
        )
