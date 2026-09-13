from datetime import UTC


def to_real_utc(value):
    """Convert an aware datetime to UTC, forcing a fold-aware comparison.

    Two datetimes sharing a ``tzinfo`` instance compare as naive wall-clock values, and the autumn transition repeats an hour, so an hour apart can read as equal or reversed; UTC has no such hour, and every operand goes through this first.
    """
    return value.astimezone(UTC)
