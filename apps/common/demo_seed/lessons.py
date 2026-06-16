from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)


LESSON_ENROLLMENT_KEYS = (
    "student_b",
    "student_a",
    "enrolled_b",
    "paperwork_b",
    "exam_ready_b",
    "failed_exam_b",
    "passed_b",
)


def pick_vehicle(*, school, category, transmission=None):
    queryset = SchoolVehicle.objects.filter(
        school=school,
        license_category=category,
        status=SchoolVehicleStatus.ACTIVE,
        is_active=True,
    )
    if transmission is not None:
        queryset = queryset.filter(transmission=transmission)
    return queryset.order_by("brand", "model", "id").first()


def create_demo_lessons(
    *,
    enrollments,
    student_membership,
    manager_membership,
    instructor_membership,
    now,
):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")

    school = enrollments["student_b"].school
    manual_b_vehicle = pick_vehicle(
        school=school,
        category=category_b,
        transmission=VehicleTransmission.MANUAL,
    ) or pick_vehicle(school=school, category=category_b)
    automatic_b_vehicle = pick_vehicle(
        school=school,
        category=category_b,
        transmission=VehicleTransmission.AUTOMATIC,
    ) or manual_b_vehicle
    a_vehicle = pick_vehicle(school=school, category=category_a)

    demo_lessons = [
        {
            "enrollment": enrollments["student_b"],
            "instructor": instructor_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=2, hours=3),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["student_b"],
            "instructor": instructor_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=3, hours=2),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["enrolled_b"],
            "instructor": instructor_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=4),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["enrolled_b"],
            "instructor": student_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=5, hours=1),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Kursant poprosił o zmianę terminu.",
        },
        {
            "enrollment": enrollments["paperwork_b"],
            "instructor": instructor_membership,
            "vehicle": automatic_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=2, hours=1),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Lekcja anulowana do czasu dostarczenia PKK.",
        },
        {
            "enrollment": enrollments["exam_ready_b"],
            "instructor": manager_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=8, hours=1),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["exam_ready_b"],
            "instructor": manager_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=3, hours=1),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["exam_ready_b"],
            "instructor": manager_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=4, hours=3),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["failed_exam_b"],
            "instructor": instructor_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=5, hours=2),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["failed_exam_b"],
            "instructor": instructor_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=6),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["student_a"],
            "instructor": student_membership,
            "vehicle": a_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=70),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["student_a"],
            "instructor": student_membership,
            "vehicle": a_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=65),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Złe warunki pogodowe.",
        },
        {
            "enrollment": enrollments["passed_b"],
            "instructor": manager_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=36),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": enrollments["passed_b"],
            "instructor": manager_membership,
            "vehicle": manual_b_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=28),
            "status": DrivingLessonStatus.COMPLETED,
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

    for enrollment_key in LESSON_ENROLLMENT_KEYS:
        enrollment = enrollments[enrollment_key]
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
