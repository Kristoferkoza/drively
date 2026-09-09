"""The tenant-independent half of support reporting: enforcing what it recorded.

That row taught the backend to record *which version* of the terms and the
privacy policy an account accepted, and both clients to send somebody to the
consent screen when a version moves. What it did not do is refuse anything: the
gate lives in the web dashboard layout and in the mobile ``(app)`` layout, and
both are redirects. A redirect is a courtesy to a browser, not a rule about who
may read data, and ``.claude/rules/security.md`` says so in one line: a hidden
route in the UI is not a security measure. A valid token plus curl walks past
both of them today.

So the rule moves to where rules live. The permission below is added to
``DEFAULT_PERMISSION_CLASSES``, which means it is the answer everywhere unless a
view says otherwise, and the views that say otherwise are the handful somebody
owing an acceptance still has to reach in order to give it.
"""

from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from apps.users.legal import get_pending_legal_documents

LEGAL_ACCEPTANCE_EXEMPT_ATTRIBUTE = "legal_acceptance_exempt"

PENDING_ACCEPTANCE_DETAIL = (
    "Zaakceptuj aktualny regulamin i politykę prywatności, aby korzystać z konta."
)
PENDING_ACCEPTANCE_CODE = "terms_not_accepted"


class HasAcceptedCurrentLegalDocuments(BasePermission):
    """Refuse everything until the account has accepted the current documents.

    Raises rather than returning ``False`` so the refusal carries a code the
    clients can act on. Both of them already know the consent screen; without a
    code they would show "brak uprawnień" for a state the person can fix in one
    tap, which is the shape of an error message that makes people write to
    support instead of clicking the button.

    Anonymous requests are not this permission's business. ``IsAuthenticated``
    sits next to it in the defaults and answers that question first, and public
    endpoints replace the defaults with ``AllowAny`` and never reach here.
    """

    def has_permission(self, request, view):
        if getattr(view, LEGAL_ACCEPTANCE_EXEMPT_ATTRIBUTE, False):
            return True

        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return True

        pending = get_pending_legal_documents(user)
        if not pending:
            return True

        raise PermissionDenied(
            {
                "detail": PENDING_ACCEPTANCE_DETAIL,
                "code": PENDING_ACCEPTANCE_CODE,
                "pendingLegalDocuments": pending,
            }
        )
