"""Signature verification for Resend's webhook (QA-MAIL-011).

Resend delivers webhooks through Svix, so the envelope and the algorithm are
Svix's, documented and open: HMAC-SHA256 over ``"{svix-id}.{svix-timestamp}."``
plus the raw body, keyed by the part of the signing secret after its
``whsec_`` prefix, base64-decoded. This mirrors
``apps.payments.providers.przelewy24.Przelewy24Adapter.verify_webhook_signature``:
stdlib ``hmac``/``hashlib``/``base64``, no SDK, no new dependency, the same
choice ``email_delivery.py`` already made for the REST adapter itself.
"""

import base64
import binascii
import hashlib
import hmac
import time

from django.conf import settings

# Long enough for ordinary delivery latency, short enough that a captured
# request cannot be replayed the next day.
SIGNATURE_TOLERANCE_SECONDS = 300


def verify_resend_webhook_signature(*, headers, body: bytes) -> bool:
    """Whether this exact body, right now, was signed by Resend/Svix.

    Takes the raw body on purpose: a signature checked against a re-encoded
    payload verifies our own formatting instead of what was sent. ``headers``
    is ``request.META``, so the values are looked up by their ``HTTP_*`` keys.
    """

    secret = getattr(settings, "RESEND_WEBHOOK_SECRET", "") or ""
    if not secret or not secret.startswith("whsec_"):
        return False

    svix_id = headers.get("HTTP_SVIX_ID", "")
    svix_timestamp = headers.get("HTTP_SVIX_TIMESTAMP", "")
    svix_signature = headers.get("HTTP_SVIX_SIGNATURE", "")
    if not (svix_id and svix_timestamp and svix_signature):
        return False

    try:
        # Svix timestamps are whole Unix seconds. ``int()``, unlike
        # ``float()``, refuses "nan"/"inf": those parse quietly into a float
        # for which ``abs(now - value) > tolerance`` is always false, which
        # would skip the replay window entirely.
        timestamp = int(svix_timestamp)
    except ValueError:
        return False
    if abs(time.time() - timestamp) > SIGNATURE_TOLERANCE_SECONDS:
        return False

    try:
        key = base64.b64decode(secret.removeprefix("whsec_"))
    except (binascii.Error, ValueError):
        return False

    signed_content = f"{svix_id}.{svix_timestamp}.".encode() + body
    expected = base64.b64encode(hmac.new(key, signed_content, hashlib.sha256).digest()).decode()

    # A key rotation carries more than one `v{n},{base64}` value separated by
    # spaces; any one of them proving out is a valid signature.
    candidates = (part.split(",", 1)[1] for part in svix_signature.split(" ") if "," in part)
    return any(hmac.compare_digest(expected, candidate) for candidate in candidates)
