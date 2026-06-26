from rest_framework.throttling import SimpleRateThrottle


class EmailScopedRateThrottle(SimpleRateThrottle):
    """Rate-limit by the e-mail address in the request body.

    The default per-IP scoped throttles bound abuse per client, but behind a
    shared NAT/CGNAT that lumps many people into one bucket, and they do not
    bound brute force against a *single* account spread across many IPs. This
    throttle keys on the submitted e-mail so account-targeted actions (login,
    password reset) are limited per account as well.

    It returns ``None`` when no e-mail is present, which tells DRF to skip this
    throttle for that request — the per-IP scoped throttle still applies.
    """

    def get_cache_key(self, request, view):
        email = (request.data.get("email") or "").strip().lower()
        if not email:
            return None
        return self.cache_format % {"scope": self.scope, "ident": email}


class LoginEmailRateThrottle(EmailScopedRateThrottle):
    scope = "login_email"


class PasswordResetEmailRateThrottle(EmailScopedRateThrottle):
    scope = "password_reset_email"
