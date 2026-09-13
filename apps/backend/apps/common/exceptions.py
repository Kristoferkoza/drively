"""Refusals that any app can answer with, carried by the default handler."""

from rest_framework import status
from rest_framework.exceptions import APIException


class StaleWrite(APIException):
    """The row moved on between the read this write was based on and the write.

    A conflict rather than a bad request: the payload was fine when it was composed, somebody else just got there first.
    """

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany."
    default_code = "stale_write"
