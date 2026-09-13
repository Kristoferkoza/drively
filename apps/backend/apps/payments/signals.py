"""Cross-app payment signals.

This app must not import school models, the dependency pointing the other way, yet a successful refund changes what the school panel reports: payments announces the fact and interested apps mirror it into their own read models.
"""

from django.dispatch import Signal

# Sent after a refund reaches SUCCEEDED, inside the refund transaction.
# kwargs: ``session`` (PaymentCheckoutSession), ``refund`` (PaymentRefund).
payment_refund_succeeded = Signal()
