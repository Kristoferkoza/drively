"""Cross-app payment signals.

apps.payments must not import school models (the dependency points the other
way), yet a successful refund changes what the school panel should report.
The signal is the seam: payments announces the fact, interested apps mirror
it into their own read models.
"""

from django.dispatch import Signal

# Sent after a refund reaches SUCCEEDED, inside the refund transaction.
# kwargs: ``session`` (PaymentCheckoutSession), ``refund`` (PaymentRefund).
payment_refund_succeeded = Signal()
