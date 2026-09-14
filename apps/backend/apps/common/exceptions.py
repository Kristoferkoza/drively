"""Refusals that any app can answer with, carried by the default handler."""

from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.settings import api_settings
from rest_framework.views import exception_handler


class StaleWrite(APIException):
    """The row moved on between the read this write was based on and the write.

    A conflict rather than a bad request: the payload was fine when it was composed, somebody else just got there first.
    """

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany."
    default_code = "stale_write"


def api_exception_handler(exc, context):
    """The default handler, with a sentence raised by a service filed where ``validate()`` files one.

    ``ValidationError("...")`` from a serializer answers under the non-field key; the same call from
    a service on a view's behalf answered as a bare list, so every client read two shapes for one thing.
    """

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
