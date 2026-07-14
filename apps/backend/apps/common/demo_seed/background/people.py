import random
from dataclasses import dataclass, field
from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS

from ..registry import register
from .constants import (
    BACKGROUND_INSTRUCTOR_COUNT,
    BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS,
    BACKGROUND_STUDENT_COUNT,
    BACKGROUND_TOTAL_WEEKS,
    DEMO_BACKGROUND_RNG_SEED,
    background_birth_date,
    background_instructor_email,
    background_person_name,
    background_phone,
    background_student_email,
)
from .scheduler_core import StudentWeekPlan, build_student_week_plans


@dataclass
class BackgroundStudent:
    enrollment: CourseEnrollment
    week_plan: StudentWeekPlan


@dataclass
class BackgroundInstructor:
    membership: SchoolStaffMembership
    weekly_pattern: dict
    roster: list[BackgroundStudent] = field(default_factory=list)


def background_window_start_date(now) -> date:
    local = timezone.localdate(now)
    monday = local - timedelta(days=local.weekday())
    return monday - timedelta(weeks=12)


def background_week_index(now, day: date) -> int:
    return (day - background_window_start_date(now)).days // 7


def _create_background_user(*, email: str, index: int):
    first_name, last_name = background_person_name(index)
    now = timezone.now()
    user, _created = get_user_model().objects.update_or_create(
        email=email,
        defaults={
            "first_name": first_name,
            "last_name": last_name,
            "birth_date": background_birth_date(index),
            "phone": background_phone(index),
            "data_confirmed_at": now,
            "terms_accepted_at": now,
            "privacy_accepted_at": now,
            "email_verified_at": now,
            "is_active": True,
        },
    )
    user.set_unusable_password()
    user.save(update_fields=["password"])
    return user


def _create_instructor_membership(*, school, user, index):
    membership, _created = SchoolStaffMembership.objects.update_or_create(
        user=user,
        school=school,
        defaults={
            "position": "Instruktor",
            "instructor_record_number": f"EWI-BG-{index + 1:04d}",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 5,
            "preferred_lesson_duration_minutes": 90,
            "is_active": True,
        },
    )
    return membership


def _create_student_enrollment(*, school, offer, user, instructor, week_plan, now):
    window_start = background_window_start_date(now)
    started_at = window_start + timedelta(weeks=week_plan.active_start_week)
    current_week = background_week_index(now, timezone.localdate(now))
    status = "INACTIVE" if week_plan.active_end_week <= current_week else "ACTIVE"
    enrollment, _created = CourseEnrollment.objects.update_or_create(
        user=user,
        school=school,
        category="B",
        defaults={
            "course_offer": offer,
            "course_variant": offer.variants.filter(is_default=True, is_active=True)
            .order_by("sort_order", "id")
            .first(),
            "course_label": offer.display_name,
            "status": status,
            "assigned_instructor": instructor,
            "assigned_instructor_at": now,
            "instructor_name": "",
            "instructor_phone": "",
            "selected_service_addons": [],
            "total_price": offer.base_price,
            "started_at": started_at,
            "theory_done": 20,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 0,
            "practice_required": 30,
        },
    )
    return enrollment


def create_background_people(
    *, school, offer, now, scenario_key: str = ""
) -> list[BackgroundInstructor]:
    rng = random.Random(DEMO_BACKGROUND_RNG_SEED)
    week_plans = build_student_week_plans(rng, BACKGROUND_STUDENT_COUNT, BACKGROUND_TOTAL_WEEKS)

    instructors: list[BackgroundInstructor] = []
    for instr_index in range(BACKGROUND_INSTRUCTOR_COUNT):
        user = _create_background_user(
            email=background_instructor_email(instr_index),
            index=instr_index,
        )
        membership = _create_instructor_membership(
            school=school,
            user=user,
            index=instr_index,
        )
        if scenario_key:
            register(scenario_key, user)
            register(scenario_key, membership)
        instructors.append(
            BackgroundInstructor(
                membership=membership,
                weekly_pattern=BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS[instr_index],
                roster=[],
            )
        )

    for student_index in range(BACKGROUND_STUDENT_COUNT):
        instr_index = student_index % BACKGROUND_INSTRUCTOR_COUNT
        instructor = instructors[instr_index]
        # Student user emails/names use an offset so they never collide with the
        # 8 instructor indices in the shared name pools.
        person_index = BACKGROUND_INSTRUCTOR_COUNT + student_index
        user = _create_background_user(
            email=background_student_email(student_index),
            index=person_index,
        )
        week_plan = week_plans[student_index]
        enrollment = _create_student_enrollment(
            school=school,
            offer=offer,
            user=user,
            instructor=instructor.membership,
            week_plan=week_plan,
            now=now,
        )
        if scenario_key:
            register(scenario_key, user)
            register(scenario_key, enrollment)
        instructor.roster.append(BackgroundStudent(enrollment=enrollment, week_plan=week_plan))

    return instructors
