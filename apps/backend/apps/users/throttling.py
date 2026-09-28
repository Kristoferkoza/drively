from rest_framework.throttling import SimpleRateThrottle

from apps.common.throttling import AtomicRateThrottleMixin, body_string


class EmailScopedRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit by the e-mail address in the request body.

    A per-IP throttle lumps a shared NAT into one bucket and bounds nothing against a single account spread across many addresses, so this keys on the submitted e-mail and returns ``None`` when there is none.
    """

    def get_cache_key(self, request, view):
        email = (body_string(request, "email") or "").strip().lower()
        if not email:
            return None
        return self.cache_format % {"scope": self.scope, "ident": email}


class LoginEmailRateThrottle(EmailScopedRateThrottle):
    scope = "login_email"


class PasswordResetEmailRateThrottle(EmailScopedRateThrottle):
    scope = "password_reset_email"


class UidScopedRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit by the ``uid`` in the request body.

    EmailScopedRateThrottle for the flows that carry a uid instead, returning ``None`` when there is none so the per-IP throttle still applies.
    """

    def get_cache_key(self, request, view):
        uid = (body_string(request, "uid") or "").strip()
        if not uid:
            return None
        return self.cache_format % {"scope": self.scope, "ident": uid}


class PasswordResetConfirmUidRateThrottle(UidScopedRateThrottle):
    scope = "password_reset_confirm_uid"
