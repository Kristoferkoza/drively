from datetime import UTC


def to_real_utc(value):
    """Convert an aware datetime to UTC, forcing a fold-aware comparison.

    Two aware datetimes that share the exact same ``tzinfo`` instance (as
    Django produces for every value passed through the same
    ``TIME_ZONE``-configured field) compare and subtract as naive wall-clock
    values, per the stdlib docs: "if both are aware and have the same tzinfo
    attribute, the common tzinfo attribute is ignored". During the autumn
    DST transition, ``TIME_ZONE = "Europe/Warsaw"`` repeats an hour on the
    wall clock, so two instants a real hour apart can compare as equal, or
    even reversed (PEP 495's ``fold`` distinguishes them, but the shortcut
    above never looks at it).

    Converting each operand to UTC first defeats that shortcut: UTC has no
    DST, so the resulting values compare and subtract on the real instant,
    not the wall-clock label. Callers must run every operand through this
    function before comparing or subtracting two lesson timestamps.
    """
    return value.astimezone(UTC)
