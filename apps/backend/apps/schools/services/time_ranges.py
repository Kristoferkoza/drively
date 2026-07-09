from datetime import time


def time_to_minutes(value):
    return value.hour * 60 + value.minute


def minutes_to_time(value):
    hours, minutes = divmod(value, 60)
    return time(hours, minutes)


def minutes_to_label(value):
    hours, minutes = divmod(value, 60)
    return f"{hours:02d}:{minutes:02d}"


def round_up_to_step(value, step):
    remainder = value % step
    if remainder == 0:
        return value
    return value + step - remainder


def merge_ranges(ranges):
    merged = []
    for start, end in sorted(ranges):
        if end <= start:
            continue
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
            continue
        merged[-1][1] = max(merged[-1][1], end)
    return [(start, end) for start, end in merged]


def subtract_ranges(base_ranges, blocked_ranges):
    remaining = list(base_ranges)
    for blocked_start, blocked_end in sorted(blocked_ranges):
        next_remaining = []
        for start, end in remaining:
            if blocked_end <= start or blocked_start >= end:
                next_remaining.append((start, end))
                continue
            if blocked_start > start:
                next_remaining.append((start, blocked_start))
            if blocked_end < end:
                next_remaining.append((blocked_end, end))
        remaining = next_remaining
    return [(start, end) for start, end in remaining if end > start]


def subtract_range(base_range, blocked_ranges):
    return subtract_ranges([base_range], blocked_ranges)


def intersect_ranges(left_ranges, right_ranges):
    intersections = []
    for left_start, left_end in left_ranges:
        for right_start, right_end in right_ranges:
            start = max(left_start, right_start)
            end = min(left_end, right_end)
            if end > start:
                intersections.append((start, end))
    return merge_ranges(intersections)


def range_overlaps(start, end, ranges):
    return any(start < range_end and end > range_start for range_start, range_end in ranges)


def range_is_inside_ranges(start, end, ranges):
    return any(start >= range_start and end <= range_end for range_start, range_end in ranges)
