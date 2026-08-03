"""Which operator handles a checkout, answered by configuration.

Two lookups, because the two questions are genuinely different:

- `get_provider_adapter(code)` answers "who is this webhook from", where an
  unknown code is untrusted input and belongs in a 4xx;
- `get_active_provider_adapter()` answers "who takes the money now", where an
  unknown code means somebody deployed a setting nobody implemented, and a stack
  that quietly falls back to the demo would take real orders and charge nobody.
"""

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from ..choices import PaymentProvider
from .base import PaymentProviderAdapter
from .demo import DemoProviderAdapter
from .przelewy24 import Przelewy24Adapter


class UnknownPaymentProvider(LookupError):
    """No adapter is registered under this code."""


_ADAPTERS: dict[str, PaymentProviderAdapter] = {}


def register_provider_adapter(adapter: PaymentProviderAdapter) -> None:
    _ADAPTERS[str(adapter.code)] = adapter


def get_provider_adapter(code: str) -> PaymentProviderAdapter:
    normalized = str(code or "").strip().upper()
    try:
        return _ADAPTERS[normalized]
    except KeyError as exc:
        raise UnknownPaymentProvider(normalized) from exc


def get_registered_provider_codes() -> tuple[str, ...]:
    return tuple(sorted(_ADAPTERS))


def get_active_provider_code() -> str:
    configured = getattr(settings, "PAYMENTS_PROVIDER", "") or PaymentProvider.DEMO
    return str(configured).strip().upper()


def get_active_provider_adapter() -> PaymentProviderAdapter:
    code = get_active_provider_code()
    try:
        return get_provider_adapter(code)
    except UnknownPaymentProvider as exc:
        raise ImproperlyConfigured(
            f"PAYMENTS_PROVIDER={code!r} has no adapter. "
            f"Registered: {', '.join(get_registered_provider_codes()) or 'none'}."
        ) from exc


register_provider_adapter(DemoProviderAdapter())
register_provider_adapter(Przelewy24Adapter())
