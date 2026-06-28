from rest_framework.throttling import SimpleRateThrottle


class SchoolUserScopedRateThrottle(SimpleRateThrottle):
    """Rate-limit school media mutations per authenticated user and school."""

    def get_cache_key(self, request, view):
        school_uuid = view.kwargs.get("school_uuid")
        if not request.user or not request.user.is_authenticated or not school_uuid:
            return None
        self.scope = view.throttle_scope
        return self.cache_format % {
            "scope": self.scope,
            "ident": f"{request.user.pk}:{school_uuid}",
        }
