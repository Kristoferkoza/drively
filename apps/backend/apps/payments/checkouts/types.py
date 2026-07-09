from dataclasses import dataclass

from ..choices import CheckoutSessionStatus
from ..models import PaymentCheckoutSession


@dataclass(frozen=True)
class CheckoutResult:
    session: PaymentCheckoutSession

    @property
    def succeeded(self) -> bool:
        return self.session.status == CheckoutSessionStatus.SUCCEEDED
