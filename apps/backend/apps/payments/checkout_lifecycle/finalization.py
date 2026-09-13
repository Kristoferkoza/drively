from ..billing_documents import issue_demo_billing_document_for_session
from ..choices import CheckoutSessionStatus
from ..entitlements import grant_entitlements_for_session
from ..promotions import cancel_promotion_redemptions_for_session
from ..statuses import is_terminal_checkout_status


def apply_terminal_checkout_effects(session, *, cancellation_reason: str) -> None:
    """What reaching a terminal status does to everything a checkout touched.

    One copy for the webhook and the manual resolution, or the next effect lands in one path and shows up as a customer charged for nothing; the notification stays at the call sites, which send it at different points.
    """
    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=cancellation_reason,
        )
