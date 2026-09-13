import uuid

from django.conf import settings
from django.utils import timezone

from ..choices import PaymentProvider


def build_provider_reference(provider: str = PaymentProvider.DEMO) -> str:
    """Our name for a payment, which the operator echoes back to us.

    The prefix follows the provider, because naming a real payment `DEMO-...` would put a lie in every settlement report and in the operator's panel.
    """

    now = timezone.now().strftime("%Y%m%d%H%M%S")
    suffix = uuid.uuid4().hex[:8].upper()
    return f"{provider}-{now}-{suffix}"


def build_checkout_return_url(session_uuid) -> str:
    """Where the operator sends the payer back to.

    A page that reads the status from our own database, so a payer returning before the notification sees "pending" rather than an unconfirmed success.
    """

    return f"{settings.FRONTEND_APP_URL.rstrip('/')}/platnosci/{session_uuid}"


def build_checkout_status_url(provider: str) -> str:
    """Where the operator reports what actually happened.

    Empty when no public base URL is configured, so registration fails where somebody is watching rather than the operator retrying into `localhost`.
    """

    base = str(getattr(settings, "PAYMENTS_PUBLIC_BASE_URL", "") or "").rstrip("/")
    if not base:
        return ""
    return f"{base}/api/v1/payments/provider-events/{provider.lower()}/"
