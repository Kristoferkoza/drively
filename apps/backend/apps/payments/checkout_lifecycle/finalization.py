from ..billing_documents import issue_demo_billing_document_for_session
from ..choices import CheckoutSessionStatus
from ..entitlements import grant_entitlements_for_session
from ..promotions import cancel_promotion_redemptions_for_session
from ..statuses import is_terminal_checkout_status


def apply_terminal_checkout_effects(session, *, cancellation_reason: str) -> None:
    """What reaching a terminal status does to everything a checkout touched.

    Paid means the buyer gets what they paid for and a document saying so; not
    paid means the promotion they burned comes back. Both webhook and manual
    resolution carried their own copy of this (L26-HYG-02), so a fourth effect
    added tomorrow would land in one path and not the other, and the difference
    would only show up as a customer who was charged and got nothing.

    The notification stays at the call sites: the two paths send it at different
    points in their own sequence, and moving it would be a behaviour change
    dressed up as deduplication.
    """
    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=cancellation_reason,
        )
