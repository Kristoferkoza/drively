"""Shared pagination query-parameter helpers."""

DEFAULT_PAGE_LIMIT = 10
MAX_PAGE_LIMIT = 100
DEFAULT_OFFSET = 0


def get_query_params(request):
    """Return query parameters for DRF and plain Django requests."""

    query_params = getattr(request, "query_params", None)
    if query_params is not None:
        return query_params

    return request.GET


def get_non_negative_int_query_param(request, name: str, default: int) -> int:
    """Read a query parameter as a non-negative integer.

    Invalid, blank and missing values fall back to ``default``. Negative values
    are normalized to ``0`` so callers can safely use the result in queryset
    slicing. The helper accepts both DRF requests and plain Django requests used
    by lower-level tests.
    """

    raw = get_query_params(request).get(name)
    if raw in (None, ""):
        return default

    try:
        value = int(raw)
    except (TypeError, ValueError):
        return default

    return max(value, 0)


def get_limit_query_param(
    request,
    name: str = "limit",
    default: int = DEFAULT_PAGE_LIMIT,
    max_value: int = MAX_PAGE_LIMIT,
) -> int:
    """Read and cap a page-size query parameter."""

    value = get_non_negative_int_query_param(request, name, default)
    return min(value, max_value)


def get_offset_query_param(
    request,
    name: str = "offset",
    default: int = DEFAULT_OFFSET,
) -> int:
    """Read a zero-based list offset query parameter."""

    return get_non_negative_int_query_param(request, name, default)
