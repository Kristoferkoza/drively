"""A mail backend that behaves like a provider having a bad minute.

Django ships backends that always succeed and backends that swallow errors,
but none that fails, so the "provider is unreachable" path had no way to be
exercised through real configuration instead of a mock.
"""

from smtplib import SMTPException

from django.core.mail.backends.base import BaseEmailBackend

FAILING_EMAIL_BACKEND = "tests.helpers.email.FailingEmailBackend"


class FailingEmailBackend(BaseEmailBackend):
    def send_messages(self, email_messages):
        raise SMTPException("Provider unreachable")
