import itertools
from dataclasses import dataclass
from datetime import timedelta

from .availability_slot_fields import (
    _slot_date,
    _slot_ends_at,
    _slot_is_available,
    _slot_starts_at,
    _slot_uuid,
    _slot_weekday,
)


@dataclass(frozen=True)
class ResolvedAvailabilitySegment:
    """One decided (available/unavailable) time range on a single calendar day.

    `slot` is the raw record that decided the segment, and what the calendar shows.
    """

    day: object
    starts_at: object
    ends_at: object
    slot: object


def _availability_segment_boundaries(day_slots):
    boundaries = set()
    for slot in day_slots:
        boundaries.add(_slot_starts_at(slot))
        boundaries.add(_slot_ends_at(slot))
    return sorted(boundaries)


def _resolve_availability_segment_slot(day_slots, segment_start, segment_end):
    # Precedence mirrors `is_lesson_within_availability_slots`: an unavailable
    # record always wins, a date exception overrides the weekly schedule, and
    # the weekly schedule is the fallback when nothing overrides it.
    for slot in day_slots:
        if (
            not _slot_is_available(slot)
            and _slot_starts_at(slot) < segment_end
            and _slot_ends_at(slot) > segment_start
        ):
            return slot

    for slot in day_slots:
        if (
            _slot_is_available(slot)
            and _slot_date(slot) is not None
            and _slot_starts_at(slot) <= segment_start
            and _slot_ends_at(slot) >= segment_end
        ):
            return slot

    for slot in day_slots:
        if (
            _slot_is_available(slot)
            and _slot_date(slot) is None
            and _slot_starts_at(slot) <= segment_start
            and _slot_ends_at(slot) >= segment_end
        ):
            return slot

    return None


def _slots_touching_day(slots, day):
    weekday = day.weekday()
    return [
        slot
        for slot in slots
        if _slot_date(slot) == day or (_slot_date(slot) is None and _slot_weekday(slot) == weekday)
    ]


def _merge_adjacent_availability_segments(segments):
    # Adjacent elementary segments decided by the same record collapse into
    # one: a full-day override should read as a single block, not three.
    merged = []
    for segment in segments:
        previous = merged[-1] if merged else None
        if (
            previous is not None
            and previous.ends_at == segment.starts_at
            and _slot_uuid(previous.slot) == _slot_uuid(segment.slot)
        ):
            merged[-1] = ResolvedAvailabilitySegment(
                day=segment.day,
                starts_at=previous.starts_at,
                ends_at=segment.ends_at,
                slot=previous.slot,
            )
            continue
        merged.append(segment)
    return merged


def _build_resolved_availability_segments_for_day(day, day_slots):
    boundaries = _availability_segment_boundaries(day_slots)
    segments = []
    for segment_start, segment_end in itertools.pairwise(boundaries):
        winning_slot = _resolve_availability_segment_slot(day_slots, segment_start, segment_end)
        if winning_slot is None:
            continue
        segments.append(
            ResolvedAvailabilitySegment(
                day=day,
                starts_at=segment_start,
                ends_at=segment_end,
                slot=winning_slot,
            )
        )
    return _merge_adjacent_availability_segments(segments)


def build_resolved_availability_segments(slots, date_from, date_to):
    """Splits `[date_from, date_to]` into resolved, non-overlapping segments.

    One owner scope at a time, because precedence means nothing across two instructors, and a stretch no record touches stays unrendered rather than defaulting to unavailable.
    """
    resolved_slots = list(slots)
    segments = []
    current_day = date_from
    while current_day <= date_to:
        day_slots = _slots_touching_day(resolved_slots, current_day)
        if day_slots:
            segments.extend(_build_resolved_availability_segments_for_day(current_day, day_slots))
        current_day += timedelta(days=1)
    return segments
