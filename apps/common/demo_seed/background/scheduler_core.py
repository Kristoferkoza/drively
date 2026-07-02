import random
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta

from apps.schools.models import DrivingLessonStatus

from .constants import (
    STUDENT_ACTIVE_LEN_RANGE,
    STUDENT_WEEKLY_PROB_RANGE,
)

# Status weights.
_PAST_STATUS_WEIGHTS = (
    (DrivingLessonStatus.COMPLETED, 0.72),
    (DrivingLessonStatus.CANCELLED, 0.16),
    (DrivingLessonStatus.NO_SHOW, 0.12),
)
_FUTURE_STATUS_WEIGHTS = (
    (DrivingLessonStatus.SCHEDULED, 0.90),
    (DrivingLessonStatus.CANCELLED, 0.10),
)


def _parse_hhmm(value: str) -> time:
    return time.fromisoformat(value)


def slots_in_block(start: time, end: time, duration_minutes: int) -> list[tuple[time, time]]:
    slots: list[tuple[time, time]] = []
    anchor = date(2000, 1, 1)
    cursor = datetime.combine(anchor, start)
    block_end = datetime.combine(anchor, end)
    step = timedelta(minutes=duration_minutes)
    while cursor + step <= block_end:
        slot_end = cursor + step
        slots.append((cursor.time(), slot_end.time()))
        cursor = slot_end
    return slots


def daily_blocks(
    weekly_pattern: dict[int, list[tuple[str, str]]],
    weekday: int,
) -> list[tuple[time, time]]:
    ranges = weekly_pattern.get(weekday, [])
    blocks = [(_parse_hhmm(start), _parse_hhmm(end)) for start, end in ranges]
    return sorted(blocks)


class VehicleAllocator:
    def __init__(self, vehicle_ids: list[int]):
        self._vehicle_ids = list(vehicle_ids)
        self._bookings: dict[int, list[tuple[datetime, datetime]]] = {
            vehicle_id: [] for vehicle_id in self._vehicle_ids
        }

    def pick_and_book(self, day: date, start: time, end: time) -> int | None:
        window_start = datetime.combine(day, start)
        window_end = datetime.combine(day, end)
        for vehicle_id in self._vehicle_ids:
            if self._is_free(vehicle_id, window_start, window_end):
                self._bookings[vehicle_id].append((window_start, window_end))
                return vehicle_id
        return None

    def _is_free(self, vehicle_id: int, window_start: datetime, window_end: datetime) -> bool:
        for booked_start, booked_end in self._bookings[vehicle_id]:
            if window_start < booked_end and booked_start < window_end:
                return False
        return True


def _weighted_choice(rng: random.Random, weights: tuple[tuple[str, float], ...]) -> str:
    total = sum(weight for _, weight in weights)
    draw = rng.random() * total
    upto = 0.0
    for value, weight in weights:
        upto += weight
        if draw <= upto:
            return value
    return weights[-1][0]


def choose_lesson_status(rng: random.Random, *, is_past: bool) -> str:
    weights = _PAST_STATUS_WEIGHTS if is_past else _FUTURE_STATUS_WEIGHTS
    return _weighted_choice(rng, weights)


@dataclass
class StudentWeekPlan:
    active_start_week: int
    active_end_week: int
    active_weeks: set[int] = field(default_factory=set)


def build_student_week_plans(
    rng: random.Random,
    student_count: int,
    total_weeks: int,
) -> list[StudentWeekPlan]:
    plans: list[StudentWeekPlan] = []
    min_len, max_len = STUDENT_ACTIVE_LEN_RANGE
    min_prob, max_prob = STUDENT_WEEKLY_PROB_RANGE
    for _ in range(student_count):
        active_len = min(rng.randint(min_len, max_len), total_weeks)
        active_start = rng.randint(0, total_weeks - active_len)
        active_end = active_start + active_len
        weekly_prob = rng.uniform(min_prob, max_prob)
        active_weeks = {
            week for week in range(active_start, active_end) if rng.random() < weekly_prob
        }
        plans.append(
            StudentWeekPlan(
                active_start_week=active_start,
                active_end_week=active_end,
                active_weeks=active_weeks,
            )
        )
    return plans
