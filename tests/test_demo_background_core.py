import random
from datetime import date, time

from apps.common.demo_seed.background.scheduler_core import (
    StudentWeekPlan,
    VehicleAllocator,
    build_student_week_plans,
    choose_lesson_status,
    daily_blocks,
    slots_in_block,
)
from apps.schools.models import DrivingLessonStatus


def test_slots_in_block_packs_90_minute_slots():
    slots = slots_in_block(time(13, 0), time(17, 0), 90)
    assert slots == [(time(13, 0), time(14, 30)), (time(14, 30), time(16, 0))]


def test_slots_in_block_respects_end_bound():
    # 08:00-12:00 fits 08:00, 09:30 (11:00+90=12:30 overflows).
    slots = slots_in_block(time(8, 0), time(12, 0), 90)
    assert slots == [(time(8, 0), time(9, 30)), (time(9, 30), time(11, 0))]


def test_daily_blocks_returns_sorted_blocks_for_weekday():
    pattern = {0: [("13:00", "17:00"), ("08:00", "12:00")]}
    assert daily_blocks(pattern, 0) == [(time(8, 0), time(12, 0)), (time(13, 0), time(17, 0))]
    assert daily_blocks(pattern, 1) == []


def test_vehicle_allocator_avoids_time_overlap():
    allocator = VehicleAllocator([10, 11])
    day = date(2026, 7, 6)
    assert allocator.pick_and_book(day, time(8, 0), time(9, 30)) == 10
    # overlapping window on the same day must move to the second vehicle
    assert allocator.pick_and_book(day, time(8, 30), time(10, 0)) == 11
    # both booked in the overlap -> no vehicle
    assert allocator.pick_and_book(day, time(9, 0), time(10, 30)) is None
    # non-overlapping later window reuses the first vehicle
    assert allocator.pick_and_book(day, time(10, 0), time(11, 30)) == 10


def test_choose_lesson_status_is_deterministic_and_scoped():
    rng = random.Random(1)
    past = [choose_lesson_status(rng, is_past=True) for _ in range(200)]
    assert set(past) <= {
        DrivingLessonStatus.COMPLETED,
        DrivingLessonStatus.CANCELLED,
        DrivingLessonStatus.NO_SHOW,
    }
    assert past.count(DrivingLessonStatus.COMPLETED) > past.count(DrivingLessonStatus.CANCELLED)

    rng = random.Random(1)
    future = [choose_lesson_status(rng, is_past=False) for _ in range(200)]
    assert set(future) <= {DrivingLessonStatus.SCHEDULED, DrivingLessonStatus.CANCELLED}
    assert future.count(DrivingLessonStatus.SCHEDULED) > future.count(DrivingLessonStatus.CANCELLED)


def test_build_student_week_plans_is_deterministic():
    plan_a = build_student_week_plans(random.Random(5), 40, 24)
    plan_b = build_student_week_plans(random.Random(5), 40, 24)
    assert len(plan_a) == 40
    assert [p.active_weeks for p in plan_a] == [p.active_weeks for p in plan_b]
    for plan in plan_a:
        assert isinstance(plan, StudentWeekPlan)
        assert plan.active_weeks <= set(range(24))
        for week in plan.active_weeks:
            assert plan.active_start_week <= week < plan.active_end_week
