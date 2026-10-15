from operator import itemgetter

from apps.common.row_sorting import sort_rows

KEYS = {"paid-at": itemgetter("paidAt")}
ROWS = [
    {"name": "a", "paidAt": 2},
    {"name": "b", "paidAt": None},
    {"name": "c", "paidAt": 3},
    {"name": "d", "paidAt": 2},
]


def _names(rows):
    return [row["name"] for row in rows]


def test_a_missing_value_goes_last_in_both_directions_and_ties_keep_their_order():
    assert _names(sort_rows(ROWS, "paid-at-desc", KEYS)) == ["c", "a", "d", "b"]
    assert _names(sort_rows(ROWS, "paid-at-asc", KEYS)) == ["a", "d", "c", "b"]


def test_an_unknown_value_falls_back_to_the_default_or_the_incoming_order():
    assert _names(sort_rows(ROWS, "paid-at-sideways", KEYS)) == ["a", "b", "c", "d"]
    assert _names(sort_rows(ROWS, "price-desc", KEYS, default="paid-at-asc")) == [
        "a",
        "d",
        "c",
        "b",
    ]
    assert _names(sort_rows(ROWS, None, KEYS)) == ["a", "b", "c", "d"]
