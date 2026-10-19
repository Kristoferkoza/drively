"""Refusals the account endpoints answer with."""

from rest_framework import status
from rest_framework.exceptions import APIException


class EmailUnavailable(APIException):
    """The message did not leave, so the caller is told to come back later.

    The alternative was a success response for a message nobody sent.
    """

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = (
        "Nie udało się wysłać wiadomości na podany adres. Spróbuj ponownie za kilka minut."
    )
    default_code = "email_unavailable"


class InvalidRefreshToken(APIException):
    """The refresh token this request carried cannot be used any more."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Twoje logowanie wygasło. Zaloguj się ponownie i spróbuj jeszcze raz."
    default_code = "invalid_refresh_token"
