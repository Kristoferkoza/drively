"""The demo operator, behind the same door a real one will use.

Nothing about how the demo behaves changes here. The functions it delegates to
are the ones that were already being called directly from the checkout; this
adapter only gives them a name the rest of the code can ask for by configuration
instead of by import.
"""

from ..choices import PaymentProvider
from ..demo_provider import (
    get_demo_provider_status_for_scenario,
    verify_demo_webhook_signature,
)
from .base import CheckoutIntent, CheckoutRegistration, RefundIntent


class DemoProviderAdapter:
    code = PaymentProvider.DEMO

    def register_checkout(self, intent: CheckoutIntent) -> CheckoutRegistration:
        # No remote call: the demo has no operator to ask, so the requested
        # scenario is the whole answer. That is the one honest difference
        # between this adapter and a real one.
        return get_demo_provider_status_for_scenario(intent.scenario)

    def verify_webhook_signature(self, *, header: str, body: bytes) -> bool:
        return verify_demo_webhook_signature(header, body)

    def refund(self, intent: RefundIntent) -> None:
        # No remote call: the demo settles a refund the moment it is asked for,
        # the same honest difference from a real adapter as register_checkout.
        del intent
