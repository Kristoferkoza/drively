from rest_framework.throttling import SimpleRateThrottle


class UserScopedRateThrottle(SimpleRateThrottle):
    """Rate-limit an authenticated user's action by DRF throttle scope."""

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        self.scope = view.throttle_scope
        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }
