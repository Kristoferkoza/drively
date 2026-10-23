from rest_framework.throttling import SimpleRateThrottle

from apps.common.throttling import AtomicRateThrottleMixin, body_string
from apps.users.emails import account_pk_from_uid
from apps.users.models import UserManager


class EmailScopedRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit by the e-mail address in the request body.

    A per-IP throttle lumps a shared NAT into one bucket and bounds nothing against a single account spread across many addresses, so this keys on the submitted e-mail and returns ``None`` when there is none.
    """

    def get_cache_key(self, request, view):
        email = UserManager.normalize_email((body_string(request, "email") or "").strip())
        if not email:
            return None
        return self.cache_format % {"scope": self.scope, "ident": email}


class LoginEmailRateThrottle(EmailScopedRateThrottle):
    scope = "login_email"


class PasswordResetEmailRateThrottle(EmailScopedRateThrottle):
    scope = "password_reset_email"


class RegisterEmailRateThrottle(EmailScopedRateThrottle):
    scope = "register_email"


class EmailVerificationEmailRateThrottle(EmailScopedRateThrottle):
    scope = "email_verify_email"


class UidScopedRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit by the account the ``uid`` in the request body names.

    EmailScopedRateThrottle for the flows that carry a uid instead, returning ``None`` when the uid cannot be read so only the per-IP throttle applies. A readable uid is counted whether or not its account exists, so a 429 reveals no account.
    """

    def get_cache_key(self, request, view):
        pk = account_pk_from_uid((body_string(request, "uid") or "").strip())
        if pk is None:
            return None
        return self.cache_format % {"scope": self.scope, "ident": pk}


class PasswordResetConfirmUidRateThrottle(UidScopedRateThrottle):
    scope = "password_reset_confirm_uid"


class EmailVerificationConfirmUidRateThrottle(UidScopedRateThrottle):
    scope = "email_verify_confirm_uid"
