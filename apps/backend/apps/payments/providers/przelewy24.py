"""Przelewy24, REST API v1.

Three things are worth knowing before reading the code.

**A notification is not a payment.** Przelewy24 posts to `urlStatus` to say a
payment happened, and that post is only a claim: it has to be confirmed with
`PUT /transaction/verify` before any money is treated as received. The signature
proves who sent the message, not that the message is true. That is why this
module verifies a signature *and* calls back.

**Every signature is the same construction with a different field list.**
SHA-384 over a compact JSON object built in a declared order, with the shared
`crc` as the last field. The three orders live in one table below, because that
is the only part of this integration that a wrong guess breaks silently, and
correcting it must be a one-line change rather than a hunt.

**The amounts are already in the operator's unit.** Przelewy24 counts in grosze
and so do we, so nothing here multiplies or divides.
"""

import base64
import hashlib
import hmac
import json
import uuid
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings

from apps.common.brand import BRAND_NAME

from ..choices import CheckoutSessionStatus, PaymentProvider, PaymentTransactionStatus
from ..exceptions import PaymentCheckoutError
from .base import CheckoutIntent, CheckoutRegistration, RefundIntent, RefundStatusResult

SANDBOX_HOST = "https://sandbox.przelewy24.pl"
PRODUCTION_HOST = "https://secure.przelewy24.pl"

REGISTER_PATH = "/api/v1/transaction/register"
VERIFY_PATH = "/api/v1/transaction/verify"
REFUND_PATH = "/api/v1/transaction/refund"
REDIRECT_PATH = "/trnRequest"

# A stable namespace so the same refund reference always yields the same
# refundsUuid: Przelewy24 treats it as the request's idempotency key, so a retry
# of the same refund must carry the same value rather than a fresh random one.
# That is also why the brand stays spelled out here instead of reading from
# `apps.common.brand`: a rename would silently re-derive every refund uuid and
# turn a retry into a second refund.
REFUND_UUID_NAMESPACE = uuid.uuid5(uuid.NAMESPACE_URL, "drively.przelewy24.refund")

DEFAULT_COUNTRY = "PL"
DEFAULT_LANGUAGE = "pl"

# The three signature recipes, in the operator's declared field order. Changing
# an order here is the whole fix if the sandbox ever disagrees; nothing else in
# this module knows what goes into a signature.
REGISTER_SIGN_FIELDS = ("sessionId", "merchantId", "amount", "currency", "crc")
NOTIFICATION_SIGN_FIELDS = (
    "merchantId",
    "posId",
    "sessionId",
    "amount",
    "originAmount",
    "currency",
    "orderId",
    "methodId",
    "statement",
    "crc",
)
VERIFY_SIGN_FIELDS = ("sessionId", "orderId", "amount", "currency", "crc")


class Przelewy24Config:
    """Credentials and the one switch that decides which host answers.

    Read at call time rather than at import, so a test can override settings and
    a deployment can rotate a key without a restart being the only way to notice.
    """

    def __init__(self):
        self.merchant_id = int(getattr(settings, "PRZELEWY24_MERCHANT_ID", 0) or 0)
        self.pos_id = int(getattr(settings, "PRZELEWY24_POS_ID", 0) or 0) or self.merchant_id
        self.api_key = str(getattr(settings, "PRZELEWY24_API_KEY", "") or "")
        self.crc = str(getattr(settings, "PRZELEWY24_CRC", "") or "")
        self.sandbox = bool(getattr(settings, "PRZELEWY24_SANDBOX", True))
        self.timeout = int(getattr(settings, "PRZELEWY24_HTTP_TIMEOUT_SECONDS", 10) or 10)

    @property
    def host(self) -> str:
        return SANDBOX_HOST if self.sandbox else PRODUCTION_HOST

    @property
    def is_complete(self) -> bool:
        return bool(self.merchant_id and self.pos_id and self.api_key and self.crc)

    def redirect_url(self, token: str) -> str:
        return f"{self.host}{REDIRECT_PATH}/{token}"


def build_sign(fields: tuple[str, ...], values: dict) -> str:
    """SHA-384 over a compact JSON object in the operator's declared field order.

    Order and separators both matter: the operator hashes the exact string it
    builds, so a re-ordered or pretty-printed object hashes to something else.
    """

    ordered = {field: values[field] for field in fields}
    payload = json.dumps(ordered, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha384(payload.encode("utf-8")).hexdigest()


def _request_json(url: str, *, payload: dict, config: Przelewy24Config, method: str) -> dict:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    credentials = f"{config.pos_id}:{config.api_key}".encode()
    request = Request(
        url,
        data=body,
        method=method,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": f"Basic {base64.b64encode(credentials).decode()}",
        },
    )

    try:
        with urlopen(request, timeout=config.timeout) as response:
            raw = response.read().decode("utf-8")
    except HTTPError as exc:
        # The operator's own error text is developer-facing and may quote the
        # request, so it is logged upward as a cause and never shown to a payer.
        raise PaymentCheckoutError("Operator płatności odrzucił żądanie.") from exc
    except URLError as exc:
        raise PaymentCheckoutError("Operator płatności jest nieosiągalny.") from exc

    try:
        decoded = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise PaymentCheckoutError("Operator płatności zwrócił nieprawidłową odpowiedź.") from exc

    if not isinstance(decoded, dict):
        raise PaymentCheckoutError("Operator płatności zwrócił nieprawidłową odpowiedź.")
    return decoded


class Przelewy24Adapter:
    code = PaymentProvider.PRZELEWY24

    def register_checkout(self, intent: CheckoutIntent) -> CheckoutRegistration:
        config = Przelewy24Config()
        if not config.is_complete:
            raise PaymentCheckoutError("Operator płatności nie jest skonfigurowany.")

        values = {
            "sessionId": intent.provider_reference,
            "merchantId": config.merchant_id,
            "amount": intent.amount,
            "currency": intent.currency,
            "crc": config.crc,
        }
        payload = {
            "merchantId": config.merchant_id,
            "posId": config.pos_id,
            "sessionId": intent.provider_reference,
            "amount": intent.amount,
            "currency": intent.currency,
            "description": intent.source_label or f"Płatność {BRAND_NAME}",
            "email": intent.payer_email,
            "country": DEFAULT_COUNTRY,
            "language": DEFAULT_LANGUAGE,
            "urlReturn": intent.return_url,
            "urlStatus": intent.status_url,
            "sign": build_sign(REGISTER_SIGN_FIELDS, values),
        }

        response = _request_json(
            f"{config.host}{REGISTER_PATH}",
            payload=payload,
            config=config,
            method="POST",
        )
        token = str((response.get("data") or {}).get("token") or "")
        if not token:
            raise PaymentCheckoutError("Operator płatności nie zwrócił tokenu transakcji.")

        # Pending, always. The operator has been told what to charge and nothing
        # has been charged yet; anything else here would be us deciding an
        # outcome that only the notification can report.
        return {
            "checkout_status": CheckoutSessionStatus.PENDING,
            "transaction_status": PaymentTransactionStatus.CREATED,
            "failure_reason": "",
            "completed_at": None,
            "processed_at": None,
            "checkout_url": config.redirect_url(token),
        }

    def verify_webhook_signature(self, *, header: str, body: bytes) -> bool:
        """Przelewy24 signs in the body, not in a header, so `header` is unused.

        Keeping the parameter is not ceremony: the seam has one shape, and an
        adapter whose signature lives elsewhere is exactly the case the shape has
        to survive.
        """

        del header

        config = Przelewy24Config()
        if not config.is_complete:
            return False

        try:
            payload = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return False
        if not isinstance(payload, dict):
            return False

        claimed = str(payload.get("sign") or "")
        if not claimed:
            return False

        values = {field: payload.get(field) for field in NOTIFICATION_SIGN_FIELDS}
        values["crc"] = config.crc
        if any(values[field] is None for field in NOTIFICATION_SIGN_FIELDS):
            return False

        return hmac.compare_digest(claimed, build_sign(NOTIFICATION_SIGN_FIELDS, values))

    def confirm_payment(
        self, *, session_id: str, order_id: int, amount: int, currency: str
    ) -> bool:
        """Ask the operator whether the money is really there.

        This is the step the redirect and the notification cannot replace. It is
        also the step that makes a replayed notification harmless: the operator
        answers about the transaction, not about the message we received.
        """

        config = Przelewy24Config()
        if not config.is_complete:
            raise PaymentCheckoutError("Operator płatności nie jest skonfigurowany.")

        values = {
            "sessionId": session_id,
            "orderId": order_id,
            "amount": amount,
            "currency": currency,
            "crc": config.crc,
        }
        response = _request_json(
            f"{config.host}{VERIFY_PATH}",
            payload={
                "merchantId": config.merchant_id,
                "posId": config.pos_id,
                "sessionId": session_id,
                "amount": amount,
                "currency": currency,
                "orderId": order_id,
                "sign": build_sign(VERIFY_SIGN_FIELDS, values),
            },
            config=config,
            method="PUT",
        )
        return str((response.get("data") or {}).get("status") or "").lower() == "success"

    def refund(self, intent: RefundIntent) -> None:
        """Ask Przelewy24 to send money back for an order it charged.

        Request shape is Przelewy24 REST API v1 (POST /transaction/refund):
        `refunds` is a list so the operator can batch, `refundsUuid` is the
        idempotency key, and Basic auth (posId:apiKey) authenticates the call the
        same way as verify. Like the signature recipes above, the exact field set
        is the one thing a wrong guess breaks silently, so it MUST be confirmed
        against the sandbox before this runs against real money. The refund is
        asynchronous on the operator's side: acceptance here is not settlement,
        which arrives later on the status URL (webhook confirmation is a
        follow-up; ponytail: optimistic accept until the refund webhook lands).
        """

        config = Przelewy24Config()
        if not config.is_complete:
            raise PaymentCheckoutError("Operator płatności nie jest skonfigurowany.")
        if intent.order_id is None:
            # The operator refunds against the order id it assigned at payment;
            # without it there is nothing on its side to refund.
            raise PaymentCheckoutError("Brak identyfikatora zamówienia operatora do zwrotu.")

        payload = {
            "requestId": intent.reference[:100],
            "refundsUuid": str(uuid.uuid5(REFUND_UUID_NAMESPACE, intent.reference)),
            "refunds": [
                {
                    "orderId": int(intent.order_id),
                    "sessionId": intent.provider_reference,
                    "amount": intent.amount,
                }
            ],
        }
        _request_json(
            f"{config.host}{REFUND_PATH}",
            payload=payload,
            config=config,
            method="POST",
        )

    def check_refund_status(self, intent: RefundIntent) -> RefundStatusResult:
        """Ask Przelewy24 what happened to a refund it already accepted.

        Not implemented against the real API: QA-OPS-005's design decision D2
        found no verifiable documentation for the exact request shape and no
        sandbox account to confirm one against, both required by `L26-PAY-03`
        slice 3/3, which has not run. The interface exists so this adapter does
        not differ in shape from `DemoProviderAdapter` and so the reconciliation
        task has something to call through the same protocol; the gap is
        `L26-PAY-03` slice 3/3's, named here rather than hidden behind a silent
        `pass`.
        """

        del intent
        raise PaymentCheckoutError(
            "Operator płatności nie obsługuje jeszcze zapytania o status zwrotu."
        )
