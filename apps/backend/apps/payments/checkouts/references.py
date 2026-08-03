import uuid

from django.conf import settings
from django.utils import timezone

from ..choices import PaymentProvider


def build_provider_reference(provider: str = PaymentProvider.DEMO) -> str:
    """Our name for a payment, which the operator echoes back to us.

    The prefix used to be the literal `DEMO`, which was true only for as long as
    there was one provider. Naming a Przelewy24 payment `DEMO-...` would put a
    lie in every settlement report and in the operator's own panel.
    """

    now = timezone.now().strftime("%Y%m%d%H%M%S")
    suffix = uuid.uuid4().hex[:8].upper()
    return f"{provider}-{now}-{suffix}"


def build_checkout_return_url(session_uuid) -> str:
    """Where the operator sends the payer back to.

    Deliberately the page we already have. It reads the status from our own
    database, so a payer who returns before the notification lands sees
    "pending" rather than a success we have not been told about.
    """

    return f"{settings.FRONTEND_APP_URL.rstrip('/')}/platnosci/{session_uuid}"


def build_checkout_status_url(provider: str) -> str:
    """Where the operator reports what actually happened.

    Empty when no public base URL is configured, which is the local default: an
    operator told to call `localhost` would retry into nothing, and a blank value
    at least fails at registration where somebody is watching.
    """

    base = str(getattr(settings, "PAYMENTS_PUBLIC_BASE_URL", "") or "").rstrip("/")
    if not base:
        return ""
    return f"{base}/api/v1/payments/provider-events/{provider.lower()}/"
