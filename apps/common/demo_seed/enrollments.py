from datetime import date, timedelta

from apps.schools.models import CourseEnrollment

from .offers import get_active_extra_selections


def get_selected_extras_total(selected_extras: list[dict[str, int | str]]) -> int:
    return sum(int(extra["totalPrice"]) for extra in selected_extras)


def create_demo_enrollments(*, student, fresh, perfect, auto_start, v_max, offers, now):
    student_auto_extras = get_active_extra_selections(offers["auto_b"], limit=1)
    perfect_vmax_extras = get_active_extra_selections(offers["vmax_b"], limit=2)

    student_auto_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=auto_start,
        category="B",
        defaults={
            "course_offer": offers["auto_b"],
            "course_label": offers["auto_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extras": student_auto_extras,
            "total_price": offers["auto_b"].base_price
            + get_selected_extras_total(student_auto_extras),
            "started_at": date(2025, 12, 1),
            "last_lesson_at": now - timedelta(days=2, hours=3),
            "next_lesson_at": now + timedelta(days=3, hours=2),
            "theory_done": 24,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 12,
            "practice_required": 30,
        },
    )
    student_vmax_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=v_max,
        category="A",
        defaults={
            "course_offer": offers["vmax_a"],
            "course_label": offers["vmax_a"].display_name,
            "status": "INACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extras": [],
            "total_price": offers["vmax_a"].base_price,
            "started_at": date(2025, 6, 15),
            "last_lesson_at": now - timedelta(days=70),
            "next_lesson_at": None,
            "theory_done": 30,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 30,
            "practice_required": 30,
        },
    )
    fresh_auto_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=fresh,
        school=auto_start,
        category="B",
        defaults={
            "course_offer": offers["auto_b"],
            "course_label": offers["auto_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extras": [],
            "total_price": offers["auto_b"].base_price,
            "started_at": date.today(),
            "last_lesson_at": None,
            "next_lesson_at": None,
            "theory_done": 0,
            "theory_required": 30,
            "first_aid_done": 0,
            "first_aid_required": 6,
            "practice_done": 0,
            "practice_required": 30,
        },
    )
    perfect_vmax_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=perfect,
        school=v_max,
        category="B",
        defaults={
            "course_offer": offers["vmax_b"],
            "course_label": offers["vmax_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extras": perfect_vmax_extras,
            "total_price": offers["vmax_b"].base_price
            + get_selected_extras_total(perfect_vmax_extras),
            "started_at": date.today() - timedelta(days=21),
            "last_lesson_at": now - timedelta(days=1, hours=2),
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "theory_done": 30,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 18,
            "practice_required": 30,
        },
    )
    return {
        "student_auto": student_auto_enrollment,
        "student_vmax": student_vmax_enrollment,
        "fresh_auto": fresh_auto_enrollment,
        "perfect_vmax": perfect_vmax_enrollment,
    }
