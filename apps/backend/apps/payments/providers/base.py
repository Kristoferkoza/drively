"""What a payment operator is, expressed as the two things we ask one to do.

An adapter says what it is called, registers a checkout and tells us whether a webhook really came from it; fees, commission and settlement stay out, being ours to compute rather than the operator's to dictate.
"""

from dataclasses import dataclass
from datetime import datetime
from typing import NotRequired, Protocol, TypedDict


class CheckoutRegistration(TypedDict):
    """The operator's answer to "I want to charge this".

    The shape the demo provider always returned, named so a second adapter has something to conform to rather than to guess.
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

    `scenario` means nothing to a real operator and everything to the demo, and it stays in the intent because a checkout path only one adapter takes is a path nobody tests for the others.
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

    Mirrors CheckoutIntent, down to our own reference so a retry is idempotent on the operator's side, and `order_id` is optional because the demo has none.
    """

    provider_reference: str
    order_id: int | None
    amount: int
    currency: str
    reference: str


class RefundStatusResult(TypedDict):
    """The operator's answer to "what happened to the refund you accepted".

    A verdict is asked for directly rather than assumed from a webhook, the discipline `confirm_payment` already applies.
    """

    status: str  # PaymentRefundStatus.PENDING | .SUCCEEDED | .FAILED
    raw: dict  # the operator's own answer, kept for audit, never trusted blindly


class PaymentProviderAdapter(Protocol):
    """The seam a real operator plugs into.

    Take money, send some back, say later what happened: an adapter's client, credentials and error mapping never leak past this protocol.
    """

    code: str

    def register_checkout(self, intent: CheckoutIntent) -> CheckoutRegistration:
        """Open a payment on the operator's side and report its initial state."""

    def verify_webhook_signature(self, *, header: str, body: bytes) -> bool:
        """Whether this exact body, right now, was signed by this operator.

        The raw body, because a signature checked against a re-encoded payload verifies our own formatting instead of what was sent.
        """

    def refund(self, intent: RefundIntent) -> None:
        """Ask the operator to return money already taken.

        Raises when the operator does not accept, so nobody records a refund the payer will not receive.
        """

    def check_refund_status(self, intent: RefundIntent) -> RefundStatusResult:
        """Ask the operator what actually happened to a refund it accepted.

        Same shape as confirm_payment, a verdict being asked for rather than assumed from a message.
        """
