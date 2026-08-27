"""What a payment operator is, expressed as the two things we ask one to do.

The checkout code used to call the demo module by name, so "which operator" was
not a question anybody could answer at runtime - it was three literals spread
across two files. This module is the question made askable: an adapter says what
it is called, registers a checkout, and tells us whether a webhook really came
from it.

Deliberately not here: fees, commission and settlement. Those are ours to
compute, not the operator's to dictate, and `fees.py` already takes the provider
code as an argument.
"""

from dataclasses import dataclass
from datetime import datetime
from typing import NotRequired, Protocol, TypedDict


class CheckoutRegistration(TypedDict):
    """The operator's answer to "I want to charge this".

    The same shape the demo provider has always returned, named so a second
    adapter has something to conform to rather than something to guess. A real
    operator fills these in from its API response; the demo decides them locally
    from the requested scenario.
    """

    checkout_status: str
    transaction_status: str
    failure_reason: str
    completed_at: datetime | None
    processed_at: datetime | None
    # Where the operator wants the payer sent, when it hosts the payment page.
    # Blank means "we host it", which is the demo and every manual entry.
    checkout_url: NotRequired[str]


@dataclass(frozen=True)
class CheckoutIntent:
    """Everything an operator needs to be told before it can answer.

    `scenario` is the odd one out: it means nothing to a real operator and
    everything to the demo, which has no remote side to ask. It stays in the
    intent rather than in a demo-only side channel, because the alternative is a
    second path through the checkout that only the demo takes - and a path only
    one adapter uses is a path nobody tests for the others.
    """

    provider_reference: str
    amount: int
    currency: str
    source_type: str
    source_id: str
    source_label: str
    scenario: str
    # Addresses are ours, not the operator's, so the caller passes them in: it
    # owns the routing and the adapter only repeats it.
    payer_email: str = ""
    return_url: str = ""
    status_url: str = ""


@dataclass(frozen=True)
class RefundIntent:
    """Everything an operator needs to be told to send money back.

    Mirrors CheckoutIntent: the identifiers the operator gave us at charge time
    (its session id and the order id it assigned), the amount in the operator's
    unit, and our own reference for the request so a retry is idempotent on its
    side. `order_id` is optional because the demo has none and refuses nothing.
    """

    provider_reference: str
    order_id: int | None
    amount: int
    currency: str
    reference: str


class RefundStatusResult(TypedDict):
    """The operator's answer to "what happened to the refund you accepted".

    A verdict is never assumed from a webhook alone; it is asked for directly,
    the same discipline `confirm_payment` already applies to a checkout.
    """

    status: str  # PaymentRefundStatus.PENDING | .SUCCEEDED | .FAILED
    raw: dict  # the operator's own answer, kept for audit, never trusted blindly


class PaymentProviderAdapter(Protocol):
    """The seam a real operator plugs into.

    A payment operator is a few conversations: we ask it to take money, we ask
    it to send some back, and it tells us later what happened. Everything else
    about a provider (its HTTP client, its credentials, its error mapping) is
    that adapter's own business and never leaks past this protocol.
    """

    code: str

    def register_checkout(self, intent: CheckoutIntent) -> CheckoutRegistration:
        """Open a payment on the operator's side and report its initial state."""

    def verify_webhook_signature(self, *, header: str, body: bytes) -> bool:
        """Whether this exact body, right now, was signed by this operator.

        Takes the raw body on purpose: a signature checked against a re-encoded
        payload verifies our own formatting instead of what was sent.
        """

    def refund(self, intent: RefundIntent) -> None:
        """Ask the operator to return money already taken.

        Raises PaymentCheckoutError if the operator does not accept the request,
        so a caller never records a refund the payer will not receive.
        """

    def check_refund_status(self, intent: RefundIntent) -> RefundStatusResult:
        """Ask the operator what actually happened to a refund it accepted.

        Same shape as confirm_payment: a verdict is never assumed from a
        message alone, it is asked for directly.
        """
