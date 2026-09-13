from rest_framework import status
from rest_framework.exceptions import APIException


class PaymentCheckoutError(APIException):
    """A payment operation the money rules refuse to carry out.

    An API exception rather than a bare error, so the default handler answers with the same body as every other refusal and no view has to rebuild one.
    """

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Nie można wykonać tej operacji płatniczej."
    default_code = "payment_checkout_error"
