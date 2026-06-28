from rest_framework.throttling import SimpleRateThrottle


class ViewScopedRateThrottle(SimpleRateThrottle):
    """Rate throttle that resolves its scope from the view at request time."""

    duration_units = {
        "s": 1,
        "m": 60,
        "h": 60 * 60,
        "d": 60 * 60 * 24,
    }

    def __init__(self):
        # SimpleRateThrottle resolves `.scope` in `__init__`, but these throttles
        # switch scope per HTTP method in the view's `get_throttles()` hook.
        # Delay resolving the configured rate until `allow_request()` receives
        # the concrete view instance.
        pass

    def allow_request(self, request, view):
        self.scope = getattr(view, "throttle_scope", None)
        if not self.scope:
            return True

        self.rate = self.get_rate()
        if self.rate is None:
            return True

        self.num_requests, self.duration = self.parse_rate(self.rate)
        return super().allow_request(request, view)

    def parse_rate(self, rate):
        """Parse rates with optional numeric duration prefixes.

        DRF handles values like ``1/hour`` by reading the first character after
        the slash. Media uploads use an exact rolling 12-hour window expressed
        as ``1/12h``, so parse that form explicitly while keeping the standard
        DRF notation supported.
        """

        if rate is None:
            return None, None

        num, period = rate.split("/")
        num_requests = int(num)
        duration_count_text = ""
        duration_unit_text = ""

        for character in period.strip().lower():
            if character.isdigit():
                if duration_unit_text:
                    break
                duration_count_text += character
                continue
            duration_unit_text += character

        duration_count = int(duration_count_text or "1")
        duration_unit = duration_unit_text[0]
        duration = duration_count * self.duration_units[duration_unit]
        return num_requests, duration


class UserScopedRateThrottle(ViewScopedRateThrottle):
    """Rate-limit an authenticated user's action by DRF throttle scope."""

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }
