"""E-mail provider adapters that sit outside the send path itself.

`apps.users.services.email_delivery` owns sending; this package owns the
inbound half a REST provider can have, a webhook whose signature has to be
verified before its body is trusted (QA-MAIL-011).
"""
