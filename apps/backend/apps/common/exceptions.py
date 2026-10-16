"""Refusals that any app can answer with, carried by the default handler."""

from django.http import Http404
from rest_framework import status
from rest_framework.exceptions import APIException, NotFound, ValidationError
from rest_framework.settings import api_settings
from rest_framework.views import exception_handler


class StaleWrite(APIException):
    """The row moved on between the read this write was based on and the write.

    A conflict rather than a bad request: the payload was fine when it was composed, somebody else just got there first.
    """

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany."
    default_code = "stale_write"


def _truncate_to_milliseconds(value):
    return value.replace(microsecond=(value.microsecond // 1000) * 1000)


def is_stale_write(expected_updated_at, current_updated_at) -> bool:
    """Has the row moved since the client last read it.

    The row lock serializes two writers but does not stop the second overwriting the first, and the comparison is at millisecond precision, because a JS date cannot carry the microseconds PostgreSQL stores.
    """
    if expected_updated_at is None:
        return False
    return _truncate_to_milliseconds(expected_updated_at) != _truncate_to_milliseconds(
        current_updated_at
    )


def api_exception_handler(exc, context):
    """The default handler, with a sentence raised by a service filed where ``validate()`` files one.

    ``ValidationError("...")`` from a serializer answers under the non-field key; the same call from
    a service on a view's behalf answered as a bare list, so every client read two shapes for one thing.
    """

    # `get_object_or_404` words its 404 as "No <Model> matches the given query.", in English.
    if isinstance(exc, Http404):
        exc = NotFound()
    response = exception_handler(exc, context)
    if response is None:
        return None
    if isinstance(exc, ValidationError) and isinstance(response.data, list):
        response.data = {api_settings.NON_FIELD_ERRORS_KEY: response.data}
    # The machine-readable twin of the body, in the same shape: a string for a
    # `detail` refusal, a list or a field map for a validation one.
    if isinstance(exc, APIException) and isinstance(response.data, dict):
        response.data["codes"] = _codes(exc)
    return response


def _codes(exc):
    try:
        return exc.get_codes()
    except AttributeError:
        # A body built by hand (a throttle carrying its limit) holds plain data
        # the twin cannot mirror, so the class code stands for the whole of it.
        return exc.default_code
