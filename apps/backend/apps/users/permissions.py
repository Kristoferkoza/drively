"""Refusing a request from an account that owes an acceptance.

The clients redirect somebody whose terms version moved, and a redirect is a courtesy to a browser rather than a rule about who may read data, so the rule lives in ``DEFAULT_PERMISSION_CLASSES``: the answer everywhere except the handful of views that person still has to reach to give it.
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

    Raises rather than returning ``False``, so the refusal carries a code the clients can act on instead of showing "brak uprawnień" for a state one tap fixes; anonymous requests are ``IsAuthenticated``'s question, asked first.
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
            },
            code=PENDING_ACCEPTANCE_CODE,
        )
