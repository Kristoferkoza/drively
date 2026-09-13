"""Signature verification for Resend's webhook.

The envelope and the algorithm are Svix's, documented and open, and this uses stdlib ``hmac``, ``hashlib`` and ``base64`` rather than an SDK, the same choice the REST adapter made.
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

    The raw body, because a signature checked against a re-encoded payload verifies our own formatting instead of what was sent.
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
        # Whole Unix seconds, and ``int()`` refuses "nan"/"inf" where
        # ``float()`` parses them into a value the tolerance check never fails.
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
