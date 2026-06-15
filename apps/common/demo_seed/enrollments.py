from datetime import date, timedelta

from apps.schools.models import CourseEnrollment

from .offers import get_active_extra_selections


def get_selected_extras_total(selected_extras: list[dict[str, int | str]]) -> int:
    return sum(int(extra["totalPrice"]) for extra in selected_extras)


def create_demo_enrollments(*, student, enrolled, passed, school, offers, now):
    b_offer = offers["b"]
    a_offer = offers["a"]
    student_b_extras = get_active_extra_selections(b_offer, limit=1)
    passed_b_extras = get_active_extra_selections(b_offer, limit=2)

    student_b_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=school,
        category="B",
        defaults={
            "course_offer": b_offer,
            "course_label": b_offer.display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extras": student_b_extras,
            "total_price": b_offer.base_price + get_selected_extras_total(student_b_extras),
            "started_at": date(2025, 12, 1),
            "last_lesson_at": now - timedelta(days=2, hours=3),
            "next_lesson_at": now + timedelta(days=3, hours=2),
            "theory_done": 24,
            "theory_required": b_offer.theory_hours or 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 12,
            "practice_required": b_offer.practice_hours or 30,
        },
    )
    student_a_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=school,
        category="A",
        defaults={
            "course_offer": a_offer,
            "course_label": a_offer.display_name,
            "status": "INACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extras": [],
            "total_price": a_offer.base_price,
            "started_at": date(2025, 6, 15),
            "last_lesson_at": now - timedelta(days=70),
            "next_lesson_at": None,
            "theory_done": a_offer.theory_hours or 30,
            "theory_required": a_offer.theory_hours or 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": a_offer.practice_hours or 20,
            "practice_required": a_offer.practice_hours or 20,
        },
    )
    enrolled_b_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=enrolled,
        school=school,
        category="B",
        defaults={
            "course_offer": b_offer,
            "course_label": b_offer.display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extras": [],
            "total_price": b_offer.base_price,
            "started_at": date.today(),
            "last_lesson_at": None,
            "next_lesson_at": None,
            "theory_done": 0,
            "theory_required": b_offer.theory_hours or 30,
            "first_aid_done": 0,
            "first_aid_required": 6,
            "practice_done": 0,
            "practice_required": b_offer.practice_hours or 30,
        },
    )
    passed_b_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=passed,
        school=school,
        category="B",
        defaults={
            "course_offer": b_offer,
            "course_label": b_offer.display_name,
            "status": "ACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extras": passed_b_extras,
            "total_price": b_offer.base_price + get_selected_extras_total(passed_b_extras),
            "started_at": date.today() - timedelta(days=21),
            "last_lesson_at": now - timedelta(days=1, hours=2),
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "theory_done": b_offer.theory_hours or 30,
            "theory_required": b_offer.theory_hours or 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 18,
            "practice_required": b_offer.practice_hours or 30,
        },
    )
    return {
        "student_b": student_b_enrollment,
        "student_a": student_a_enrollment,
        "enrolled_b": enrolled_b_enrollment,
        "passed_b": passed_b_enrollment,
    }
