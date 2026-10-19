import random
from collections import Counter
from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    DrivingLessonTopic,
    LessonOfficialEntryStatus,
    LessonSignatureMethod,
)
from apps.schools.selectors.lesson_documentation import outstanding_official_entries
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from apps.schools.services.lesson_practice_units import calculate_practice_units_from_time_range

from ..registry import register
from ..time_helpers import demo_datetime_on_date
from .availability import background_leave_dates
from .constants import (
    BACKGROUND_LEAVE_INSTRUCTOR_INDEX,
    BACKGROUND_STUDENT_EMAIL_PREFIX,
    BACKGROUND_TOTAL_WEEKS,
    DEMO_BACKGROUND_LESSON_SEED,
    LESSON_DURATION_MINUTES,
)
from .people import background_week_index, background_window_start_date
from .scheduler_core import (
    VehicleAllocator,
    choose_lesson_status,
    daily_blocks,
    slots_in_block,
)

_TOPICS = [
    DrivingLessonTopic.CITY_TRAFFIC,
    DrivingLessonTopic.MANEUVERS,
    DrivingLessonTopic.PARKING,
    DrivingLessonTopic.GENERAL,
    DrivingLessonTopic.EXAM_ROUTES,
]

_SIGNED_FRACTION = 0.4
_LOCKED_FRACTION = 0.2


def create_background_lessons(
    *, school, background_instructors, vehicles, now, scenario_key: str = "", presentation=False
) -> list[DrivingLesson]:
    category_b = LicenseCategory.objects.get(code="B")
    # Seeded demo data, not a secret.
    rng = random.Random(DEMO_BACKGROUND_LESSON_SEED)  # noqa: S311
    allocator = VehicleAllocator([vehicle.id for vehicle in vehicles])
    vehicles_by_id = {vehicle.id: vehicle for vehicle in vehicles}
    window_start = background_window_start_date(now)

    created: list[DrivingLesson] = []

    leave_dates = background_leave_dates(now)
    placed_count: Counter[int] = Counter()

    for instr_index, instructor in enumerate(background_instructors):
        # The absence is a full-day exception, so the weekly pattern alone does
        # not say when that persona can teach: skipping those days keeps every
        # lesson inside the availability this layer published.
        unavailable_dates = (
            leave_dates if instr_index == BACKGROUND_LEAVE_INSTRUCTOR_INDEX else frozenset()
        )
        placed_week: set[tuple[int, int]] = set()  # (enrollment_id, week_index)
        for day_offset in range(BACKGROUND_TOTAL_WEEKS * 7):
            day = window_start + timedelta(days=day_offset)
            if day in unavailable_dates:
                continue
            week = background_week_index(now, day)
            blocks = daily_blocks(instructor.weekly_pattern, day.weekday())
            if not blocks:
                continue
            day_slots = [
                slot for block in blocks for slot in slots_in_block(*block, LESSON_DURATION_MINUTES)
            ]
            slot_index = 0
            # A fixed roster order fills a busy week with the same learners and leaves the
            # last ones with hours on the card and no lesson behind them.
            roster = (
                sorted(instructor.roster, key=lambda s: placed_count[s.enrollment.id])
                if presentation
                else instructor.roster
            )
            for student in roster:
                if week not in student.week_plan.active_weeks:
                    continue
                if (student.enrollment.id, week) in placed_week:
                    continue
                lesson = _place_lesson(
                    school=school,
                    instructor=instructor.membership,
                    student=student,
                    category=category_b,
                    day=day,
                    day_slots=day_slots,
                    slot_index_start=slot_index,
                    allocator=allocator,
                    vehicles_by_id=vehicles_by_id,
                    rng=rng,
                    now=now,
                    scenario_key=scenario_key,
                )
                if lesson is None:
                    continue
                created.append(lesson[0])
                slot_index = lesson[1] + 1
                placed_week.add((student.enrollment.id, week))
                placed_count[student.enrollment.id] += 1

        _refresh_enrollment_markers(instructor, now)

    return created


def _place_lesson(
    *,
    school,
    instructor,
    student,
    category,
    day,
    day_slots,
    slot_index_start,
    allocator,
    vehicles_by_id,
    rng,
    now,
    scenario_key: str = "",
):
    for slot_index in range(slot_index_start, len(day_slots)):
        start_time, end_time = day_slots[slot_index]
        vehicle_id = allocator.pick_and_book(day, start_time, end_time)
        if vehicle_id is None:
            continue
        starts_at = demo_datetime_on_date(day, hour=start_time.hour, minute=start_time.minute)
        ends_at = starts_at + timedelta(minutes=LESSON_DURATION_MINUTES)
        is_past = starts_at < now
        status = choose_lesson_status(rng, is_past=is_past)
        topic = _TOPICS[rng.randrange(len(_TOPICS))]
        lesson = _persist_lesson(
            school=school,
            enrollment=student.enrollment,
            instructor=instructor,
            vehicle=vehicles_by_id[vehicle_id],
            category=category,
            starts_at=starts_at,
            ends_at=ends_at,
            status=status,
            topic=topic,
            rng=rng,
            scenario_key=scenario_key,
        )
        return lesson, slot_index
    return None


def _persist_lesson(
    *,
    school,
    enrollment,
    instructor,
    vehicle,
    category,
    starts_at,
    ends_at,
    status,
    topic,
    rng,
    scenario_key: str = "",
):
    completed = status == DrivingLessonStatus.COMPLETED
    cancelled = status == DrivingLessonStatus.CANCELLED
    no_show = status == DrivingLessonStatus.NO_SHOW
    lesson, _created = DrivingLesson.objects.update_or_create(
        enrollment=enrollment,
        starts_at=starts_at,
        defaults={
            "school": school,
            "instructor": instructor,
            "vehicle": vehicle,
            "category": category,
            "status": status,
            "ends_at": ends_at,
            "practice_units": calculate_practice_units_from_time_range(starts_at, ends_at),
            "topic": topic,
            "completion_note": "Jazda zrealizowana zgodnie z planem." if completed else "",
            "completed_by": instructor.user if completed else None,
            "completed_at": ends_at if completed else None,
            "cancellation_reason": "Termin przeniesiony na prośbę kursanta." if cancelled else "",
            "cancelled_at": starts_at - timedelta(hours=6) if cancelled else None,
            "no_show_note": "Kursant nie pojawił się (tło demo)." if no_show else "",
            "no_show_marked_by": instructor.user if no_show else None,
            "no_show_marked_at": starts_at + timedelta(minutes=15) if no_show else None,
        },
    )
    if scenario_key:
        register(scenario_key, lesson)
    if completed:
        _apply_completion_documentation(lesson=lesson, rng=rng)
    return lesson


def _apply_completion_documentation(*, lesson, rng):
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=lesson.completed_by,
    )
    # One draw gates both branches; since _LOCKED_FRACTION < _SIGNED_FRACTION every
    # locked entry is also signed.
    roll = rng.random()
    if roll < _SIGNED_FRACTION:
        _sign(official_entry, lesson)
    if roll < _LOCKED_FRACTION:
        _lock(official_entry, lesson)


def _sign(official_entry, lesson):
    if official_entry.instructor_signed_at is not None:
        return
    official_entry.instructor_signed_at = lesson.ends_at + timedelta(minutes=5)
    official_entry.instructor_signature_method = LessonSignatureMethod.SESSION_CONFIRMATION
    official_entry.updated_by = lesson.completed_by
    official_entry.save(
        update_fields=[
            "instructor_signed_at",
            "instructor_signature_method",
            "updated_by",
            "updated_at",
        ]
    )


def _lock(official_entry, lesson):
    if official_entry.status == LessonOfficialEntryStatus.LOCKED:
        return
    # `lock_lesson_official_entry` refuses a lock without both signatures; the
    # instructor's comes from `_sign`, the learner signs the paper card at the car.
    if official_entry.student_signed_at is None:
        official_entry.student_signed_at = lesson.ends_at + timedelta(minutes=7)
        official_entry.student_signature_method = LessonSignatureMethod.PAPER
    official_entry.status = LessonOfficialEntryStatus.SIGNED
    official_entry.save(
        update_fields=[
            "student_signed_at",
            "student_signature_method",
            "status",
            "updated_at",
        ]
    )
    official_entry.lock(locked_by=lesson.completed_by)


def settle_background_documentation(*, school, now, keep_open: int = 6):
    """Sign and lock the background's documentation but its few newest entries of the last two days.

    A presentation shows a school whose instructors close a lesson at the curb, and a few hundred open entries say the opposite; the lessons themselves, and the random stream that placed them, stay as they were.
    """
    entries = list(
        outstanding_official_entries(now=now)
        .filter(school=school, enrollment__user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX)
        .order_by("-ended_at")
    )
    recent = [entry for entry in entries if entry.ended_at >= now - timedelta(days=2)]
    kept = {entry.pk for entry in recent[:keep_open]}
    for entry in entries:
        if entry.pk not in kept:
            _sign(entry, entry.lesson)
            _lock(entry, entry.lesson)


def _refresh_enrollment_markers(instructor, now):
    for student in instructor.roster:
        enrollment = student.enrollment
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
