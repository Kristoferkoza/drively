"""A mail backend that fails like a provider having a bad minute: Django ships none, so the
unreachable-provider path is exercised through real configuration, not a mock.
"""

from smtplib import SMTPException

from django.core.mail.backends.base import BaseEmailBackend

FAILING_EMAIL_BACKEND = "tests.helpers.email.FailingEmailBackend"


class FailingEmailBackend(BaseEmailBackend):
    def send_messages(self, email_messages):
        raise SMTPException("Provider unreachable")
