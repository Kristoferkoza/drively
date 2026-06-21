from datetime import time

from apps.schools.services.time_ranges import (
    intersect_ranges,
    merge_ranges,
    minutes_to_label,
    minutes_to_time,
    range_is_inside_ranges,
    range_overlaps,
    round_up_to_step,
    subtract_range,
    subtract_ranges,
    time_to_minutes,
)


def test_time_range_helpers_convert_between_time_minutes_and_labels():
    assert time_to_minutes(time(8, 30)) == 510
    assert minutes_to_time(510) == time(8, 30)
    assert minutes_to_label(510) == "08:30"


def test_time_range_helpers_merge_and_subtract_overlapping_ranges():
    assert merge_ranges([(600, 660), (540, 600), (700, 720), (710, 750)]) == [
        (540, 660),
        (700, 750),
    ]
    assert subtract_ranges([(480, 720)], [(540, 570), (600, 660)]) == [
        (480, 540),
        (570, 600),
        (660, 720),
    ]
    assert subtract_range((480, 720), [(420, 540), (660, 780)]) == [
        (540, 660),
    ]


def test_time_range_helpers_intersect_and_check_membership():
    ranges = intersect_ranges([(480, 720)], [(540, 600), (660, 780)])

    assert ranges == [(540, 600), (660, 720)]
    assert range_is_inside_ranges(550, 590, ranges)
    assert not range_is_inside_ranges(590, 670, ranges)
    assert range_overlaps(590, 610, ranges)
    assert not range_overlaps(600, 660, ranges)


def test_round_up_to_step_returns_next_boundary():
    assert round_up_to_step(540, 30) == 540
    assert round_up_to_step(541, 30) == 570
