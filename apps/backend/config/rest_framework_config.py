from config.throttle_rates import THROTTLE_RATES
from config.throttle_scaling import scale_throttle_rates


def build_rest_framework(*, num_proxies, throttle_multiplier):
    # Production's rates; `docker-compose.yml` scales the counts for a local browser suite,
    # and pytest always gets 1 because the throttle tests measure the real rates.
    return {
        "DEFAULT_AUTHENTICATION_CLASSES": (
            "apps.users.authentication.EmailVerifiedJWTAuthentication",
        ),
        # Two answers, both required. The second: an account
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
        # DRF 3.18 turned `many=True` errors into an index-keyed dict; clients still read the list.
        "LIST_SERIALIZER_ERRORS_AS_DICT": False,
        "EXCEPTION_HANDLER": "apps.common.exceptions.api_exception_handler",
        # Not DRF's own classes: theirs rewrite a list of timestamps and lose most
        # of a burst. See apps/common/throttling.py and docs/development/rate-limiting.md.
        "DEFAULT_THROTTLE_CLASSES": [
            "apps.common.throttling.AtomicAnonRateThrottle",
            "apps.common.throttling.AtomicUserRateThrottle",
        ],
        # The number of proxies appending a trusted address; 0 trusts only the socket, since the
        # client writes X-Forwarded-For. It picks both the rate-limit bucket and the sign-in journal
        # address (`get_client_ip`); pytest always gets 0 so the forged-header tests stay honest.
        "NUM_PROXIES": num_proxies,
        "DEFAULT_THROTTLE_RATES": scale_throttle_rates(THROTTLE_RATES, throttle_multiplier),
    }
