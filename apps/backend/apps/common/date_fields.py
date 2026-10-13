"""A date the product can compute with, for any serializer that takes one from a client."""

from datetime import date

from rest_framework import serializers

# Wide enough for any real birth date, licence or deadline, and narrow enough that adding years,
# months or days to it never walks past `date.max`, which answered 500 instead of 400.
EARLIEST_DATE = date(1900, 1, 1)
LATEST_DATE = date(2100, 12, 31)
OUT_OF_RANGE_MESSAGE = "Podaj datę z lat 1900–2100."


class BoundedDateField(serializers.DateField):
    default_error_messages = {"out_of_range": OUT_OF_RANGE_MESSAGE}

    def to_internal_value(self, value):
        parsed = super().to_internal_value(value)
        if not EARLIEST_DATE <= parsed <= LATEST_DATE:
            self.fail("out_of_range")
        return parsed


class BoundedDateTimeField(serializers.DateTimeField):
    # "overflow" is DRF's own refusal when the school's time zone walks the value past year 9999.
    default_error_messages = {
        "out_of_range": OUT_OF_RANGE_MESSAGE,
        "overflow": OUT_OF_RANGE_MESSAGE,
    }

    def to_internal_value(self, value):
        parsed = super().to_internal_value(value)
        if not EARLIEST_DATE <= parsed.date() <= LATEST_DATE:
            self.fail("out_of_range")
        return parsed
