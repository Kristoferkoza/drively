import random
from dataclasses import dataclass, field
from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION

from ..registry import register
from .constants import (
    BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX,
    BACKGROUND_HEAVY_LOAD_WEEKLY_PATTERN,
    BACKGROUND_INSTRUCTOR_CATEGORIES,
    BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS,
    BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX,
    BACKGROUND_LOW_AVAILABILITY_WEEKLY_PATTERN,
    BACKGROUND_SUSPENDED_STUDENT_INDICES,
    BACKGROUND_TOTAL_WEEKS,
    BACKGROUND_UNASSIGNED_INSTRUCTOR_STUDENT_INDICES,
    DEMO_BACKGROUND_RNG_SEED,
    background_birth_date,
    background_instructor_count,
    background_instructor_email,
    background_person_name,
    background_phone,
    background_progress,
    background_student_count,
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


def create_background_user(
    *, email: str, index: int, email_verified: bool = True, varied: bool = False
):
    first_name, last_name = background_person_name(index, varied=varied)
    now = timezone.now()
    user, _created = get_user_model().objects.update_or_create(
        email=email,
        defaults={
            "first_name": first_name,
            "last_name": last_name,
            "birth_date": background_birth_date(index),
            "phone": background_phone(index, varied=varied),
            "data_confirmed_at": now,
            "terms_accepted_at": now,
            "privacy_accepted_at": now,
            "terms_accepted_version": CURRENT_TERMS_VERSION,
            "privacy_accepted_version": CURRENT_PRIVACY_VERSION,
            "email_verified_at": now if email_verified else None,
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
            "instructor_record_number": f"EWI-BG-{index + 1:04d}",
            "categories": BACKGROUND_INSTRUCTOR_CATEGORIES[
                index % len(BACKGROUND_INSTRUCTOR_CATEGORIES)
            ],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 90,
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    return membership


def _background_weekly_pattern(index: int) -> dict:
    if index == BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX:
        return BACKGROUND_LOW_AVAILABILITY_WEEKLY_PATTERN
    if index == BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX:
        return BACKGROUND_HEAVY_LOAD_WEEKLY_PATTERN
    return BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS[index % len(BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS)]


def _create_student_enrollment(
    *, school, offer, user, instructor, week_plan, now, student_index, presentation=False
):
    window_start = background_window_start_date(now)
    started_at = window_start + timedelta(weeks=week_plan.active_start_week)
    current_week = background_week_index(now, timezone.localdate(now))
    status = "INACTIVE" if week_plan.active_end_week <= current_week else "ACTIVE"
    if student_index in BACKGROUND_SUSPENDED_STUDENT_INDICES:
        status = CourseEnrollmentStatus.SUSPENDED
    unassigned = student_index in BACKGROUND_UNASSIGNED_INSTRUCTOR_STUDENT_INDICES
    theory_done, practice_done = background_progress(student_index)
    if presentation and unassigned:
        # Hours driven and weeks of waiting with nobody to teach read as neglect; in a
        # presentation this learner signed up for the group starting next Monday.
        today = timezone.localdate(now)
        started_at = today + timedelta(days=7 - today.weekday())
        theory_done, practice_done = 0, 0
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
            "assigned_instructor": None if unassigned else instructor,
            "assigned_instructor_at": None if unassigned else now,
            # Waiting for somebody, which is the state the panel has a page for:
            # people waiting for nobody in particular left that page with no
            # address to open.
            "preferred_instructor": instructor if unassigned else None,
            "instructor_name": "",
            "instructor_phone": "",
            "selected_service_addons": [],
            "total_price": offer.base_price,
            "started_at": started_at,
            "theory_done": theory_done,
            # cat. B's 30h theory total is 26h of lectures + 4h of
            # first aid (§ 9 ust. 1 pkt 1), tracked as two counters that sum to
            # the advertised total rather than one 30h bar plus a separate 4h.
            "theory_required": 26,
            "first_aid_done": 4,
            "first_aid_required": 4,
            "practice_done": practice_done,
            "practice_required": 30,
        },
    )
    return enrollment, unassigned


def create_background_people(
    *, school, offer, now, scenario_key: str = "", varied: bool = False
) -> list[BackgroundInstructor]:
    # Seeded demo data, not a secret.
    rng = random.Random(DEMO_BACKGROUND_RNG_SEED)  # noqa: S311
    student_count = background_student_count()
    instructor_count = background_instructor_count()
    week_plans = build_student_week_plans(rng, student_count, BACKGROUND_TOTAL_WEEKS)

    instructors: list[BackgroundInstructor] = []
    for instr_index in range(instructor_count):
        user = create_background_user(
            email=background_instructor_email(instr_index),
            index=instr_index,
            varied=varied,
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
                weekly_pattern=_background_weekly_pattern(instr_index),
                roster=[],
            )
        )

    for student_index in range(student_count):
        instr_index = student_index % instructor_count
        instructor = instructors[instr_index]
        # Student user emails/names use an offset so they never collide with the
        # 8 instructor indices in the shared name pools.
        person_index = instructor_count + student_index
        # One learner stays unverified and without a usable password, because
        # the school's invitation button renders only for an account nobody has
        # activated yet, and a roster where everyone is activated hides it.
        user = create_background_user(
            email=background_student_email(student_index),
            index=person_index,
            email_verified=student_index != 0,
            varied=varied,
        )
        week_plan = week_plans[student_index]
        enrollment, unassigned = _create_student_enrollment(
            school=school,
            offer=offer,
            user=user,
            instructor=instructor.membership,
            week_plan=week_plan,
            now=now,
            student_index=student_index,
            presentation=varied,
        )
        if scenario_key:
            register(scenario_key, user)
            register(scenario_key, enrollment)
        if not unassigned:
            # A student "waiting for an instructor" persona has no lessons yet.
            instructor.roster.append(BackgroundStudent(enrollment=enrollment, week_plan=week_plan))

    return instructors
