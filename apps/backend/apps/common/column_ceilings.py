"""The largest value an integer column holds, declared as `max_value` by a field that writes to it."""

# PostgreSQL's `integer` and `smallint`, behind PositiveIntegerField and PositiveSmallIntegerField:
# a larger number fails the write with a DataError, a 500 instead of a 400 at the field.
INTEGER_CEILING = 2_147_483_647
SMALL_INTEGER_CEILING = 32_767
