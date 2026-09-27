from config.throttle_rates import THROTTLE_RATES
from config.throttle_scaling import scale_throttle_rates


def build_rest_framework(*, num_proxies, throttle_multiplier):
    # The rates are production's, and a local stack running the browser suite
    # spends the tight ones by lunch. The multiplier scales only the counts, so every
    # scope keeps its window, and `docker-compose.yml` is the only thing that sets
    # it. Pytest always gets 1, because the throttle tests measure the real rates.
    return {
        "DEFAULT_AUTHENTICATION_CLASSES": (
            "apps.users.authentication.EmailVerifiedJWTAuthentication",
        ),
        # Two answers, both required. The second one is L26-OPER-08: an account
        # owing an acceptance of the current terms reads nothing until it gives
        # one, and that is decided here rather than in a client layout.
        "DEFAULT_PERMISSION_CLASSES": (
            "rest_framework.permissions.IsAuthenticated",
            "apps.users.permissions.HasAcceptedCurrentLegalDocuments",
        ),
        "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
        # One key for a sentence about the whole request, whether `validate()`
        # raised it or a service did; the handler folds the second into the first.
        "NON_FIELD_ERRORS_KEY": "nonFieldErrors",
        "EXCEPTION_HANDLER": "apps.common.exceptions.api_exception_handler",
        # Not DRF's own classes: theirs rewrite a list of timestamps and lose most
        # of a burst. See apps/common/throttling.py and docs/development/rate-limiting.md.
        "DEFAULT_THROTTLE_CLASSES": [
            "apps.common.throttling.AtomicAnonRateThrottle",
            "apps.common.throttling.AtomicUserRateThrottle",
        ],
        # SEC-10: with NUM_PROXIES unset, DRF identifies a client by the whole
        # X-Forwarded-For header, which the client writes. Rotating it turned every
        # anonymous limit into no limit at all - the audit of 2026-08-01 sent three
        # requests with three invented addresses and got three 200s past a bucket
        # that was already empty. The count is the number of proxies that append a
        # trusted address; 0 means "trust nothing but the socket", which is the only
        # safe default for a deployment target nobody has chosen yet.
        #
        # It decides two things at once, and they have to agree: which bucket a rate
        # limit counts into, and which address the sign-in journal records
        # (`apps/users/serializers/common.py`, `get_client_ip`).
        #
        # Pytest always gets 0, the same way the throttle multiplier is pinned
        # below. Two regression tests assert what an untrusted deployment does with
        # an invented header, and a compose value reaching them would turn both
        # green for the wrong reason.
        "NUM_PROXIES": num_proxies,
        "DEFAULT_THROTTLE_RATES": scale_throttle_rates(THROTTLE_RATES, throttle_multiplier),
    }
