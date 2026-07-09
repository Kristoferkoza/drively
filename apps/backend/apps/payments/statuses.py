from .choices import CheckoutSessionStatus


def is_terminal_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.SUCCEEDED,
        CheckoutSessionStatus.FAILED,
        CheckoutSessionStatus.CANCELLED,
        CheckoutSessionStatus.EXPIRED,
    )


def is_expirable_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.PENDING,
        CheckoutSessionStatus.REQUIRES_ACTION,
    )
