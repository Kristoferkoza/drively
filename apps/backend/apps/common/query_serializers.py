"""Fields for reading query parameters through a serializer, the one way a view takes its filters."""

from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from .date_fields import EARLIEST_DATE, LATEST_DATE


class ClampedIntegerField(serializers.IntegerField):
    """An integer corrected rather than refused: a silly page size or window becomes the nearest sane one, never a 400."""

    def __init__(self, *, default, minimum=0, maximum=None, **kwargs):
        super().__init__(required=False, default=default, **kwargs)
        self.minimum = minimum
        self.maximum = maximum

    def to_internal_value(self, data):
        try:
            value = int(str(data).strip())
        except (TypeError, ValueError):
            return self.default
        if self.minimum is not None:
            value = max(value, self.minimum)
        if self.maximum is not None:
            value = min(value, self.maximum)
        return value


class FlagField(serializers.BooleanField):
    """``1`` or ``true`` switches the flag on; anything else, including garbage, leaves it off."""

    def __init__(self, **kwargs):
        super().__init__(required=False, default=False, **kwargs)

    def to_internal_value(self, data):
        return str(data).strip().lower() in {"1", "true"}


class OptionalUUIDField(serializers.UUIDField):
    """A UUID filter where an empty value means "no filter" rather than a bad one."""

    def __init__(self, **kwargs):
        super().__init__(required=False, allow_null=True, **kwargs)

    def to_internal_value(self, data):
        if isinstance(data, str) and not data.strip():
            return None
        return super().to_internal_value(data)


class OptionalDateField(serializers.DateField):
    """A date filter where an empty value means "no filter"."""

    def __init__(self, **kwargs):
        super().__init__(required=False, allow_null=True, **kwargs)

    def to_internal_value(self, value):
        if isinstance(value, str) and not value.strip():
            return None
        return super().to_internal_value(value)


class LenientDateField(OptionalDateField):
    """``OptionalDateField`` for a filter that has always ignored a date it could not read."""

    def to_internal_value(self, value):
        try:
            parsed = super().to_internal_value(value)
        except serializers.ValidationError:
            return None
        # A date outside the product's range is unreadable too: a week added to 9999-12-31 is a 500.
        if parsed is not None and not EARLIEST_DATE <= parsed <= LATEST_DATE:
            return None
        return parsed


class TextField(serializers.CharField):
    """A free-text filter: optional, may be blank, and ``None`` when absent so callers keep their ``or ""`` habit."""

    def __init__(self, **kwargs):
        super().__init__(required=False, allow_blank=True, allow_null=True, **kwargs)


class PagedQuerySerializer(serializers.Serializer):
    """``limit`` and ``offset`` as every list reads them; a list with its own page size overrides ``limit``."""

    limit = ClampedIntegerField(default=10, maximum=100)
    offset = ClampedIntegerField(default=0)


def read_query(serializer_class, request):
    """The validated query parameters of ``request``, or the 400 the serializer raises."""

    serializer = serializer_class(data=request.query_params)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


DEFAULT_RANGE_DAYS = 13
MAX_RANGE_DAYS = 30


def resolve_date_range(attrs, *, too_long_message):
    """Fill ``dateFrom`` and ``dateTo``: from today, two weeks unless asked, 31 days at most."""

    date_from = attrs.get("dateFrom") or timezone.localdate()
    date_to = attrs.get("dateTo") or date_from + timedelta(days=DEFAULT_RANGE_DAYS)
    if date_to < date_from:
        raise serializers.ValidationError(
            {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."},
            code="date_to_before_date_from",
        )
    if (date_to - date_from).days > MAX_RANGE_DAYS:
        raise serializers.ValidationError({"dateTo": too_long_message}, code="date_range_too_long")
    attrs["dateFrom"] = date_from
    attrs["dateTo"] = date_to
    return attrs
