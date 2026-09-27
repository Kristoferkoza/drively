from django.core.exceptions import ImproperlyConfigured

_KNOWN_EMAIL_PROVIDERS = ("smtp", "resend")
# Backends that accept every message and deliver none of them. Useful in
# development, indistinguishable from a working channel in production.
_SILENT_EMAIL_BACKENDS = (
    "django.core.mail.backends.console.EmailBackend",
    "django.core.mail.backends.dummy.EmailBackend",
    "django.core.mail.backends.locmem.EmailBackend",
    "django.core.mail.backends.filebased.EmailBackend",
)


def check_email_settings(
    *, provider, backend, host, resend_api_key, resend_webhook_secret, debug_links, debug
):
    if provider not in _KNOWN_EMAIL_PROVIDERS:
        # A typo used to fall through to a default, which is how a deployment ends
        # up sending nothing while every log line says it is fine.
        raise ImproperlyConfigured(
            f"EMAIL_PROVIDER is {provider!r}; expected one of {', '.join(_KNOWN_EMAIL_PROVIDERS)}."
        )

    if not debug:
        # Account mail (verification, password reset) and notifications share this
        # channel, so a channel that cannot send is a product that cannot register
        # anyone. Refuse to start rather than find out from a user.
        if provider == "smtp" and backend in _SILENT_EMAIL_BACKENDS:
            raise ImproperlyConfigured(
                f"EMAIL_BACKEND is set to {backend} in a non-DEBUG environment. "
                "Emails will be silently lost. Set EMAIL_BACKEND to a real mail backend, "
                "switch EMAIL_PROVIDER to a provider adapter, or set DJANGO_DEBUG=true "
                "for local development."
            )
        if (
            provider == "smtp"
            and backend == "django.core.mail.backends.smtp.EmailBackend"
            and not host
        ):
            raise ImproperlyConfigured(
                "EMAIL_HOST is empty while EMAIL_PROVIDER=smtp. The configuration looks "
                "complete and sends nothing. Set EMAIL_HOST or pick another provider."
            )
        if provider == "resend" and not resend_api_key:
            raise ImproperlyConfigured(
                "RESEND_API_KEY is empty while EMAIL_PROVIDER=resend. Every message would "
                "be recorded as skipped and no account could be verified."
            )
        if provider == "resend" and not resend_webhook_secret:
            # QA-MAIL-011: production on Resend without a configured webhook secret
            # is back to the exact state the card describes, only quietly instead
            # of loudly - "delivered" means nothing and nothing ever hears about a
            # bounce or a complaint.
            raise ImproperlyConfigured(
                "RESEND_WEBHOOK_SECRET is empty while EMAIL_PROVIDER=resend. Bounces and "
                "complaints could never be attributed, and a suppressed address would "
                "never be recorded."
            )

    if debug_links and not debug:
        raise ImproperlyConfigured(
            "EMAIL_DEBUG_LINKS must not be enabled outside DEBUG mode, "
            "it exposes one-time account tokens (password reset, email verification) in API responses."
        )


def check_payments_settings(*, payments_provider, sandbox, debug):
    if payments_provider.strip().upper() == "PRZELEWY24" and sandbox and not debug:
        raise ImproperlyConfigured(
            "PAYMENTS_PROVIDER=PRZELEWY24 with PRZELEWY24_SANDBOX enabled outside DEBUG, "
            "the sandbox takes no real money, so a production stack configured this way "
            "would report paid orders nobody paid for."
        )
