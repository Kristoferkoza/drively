from datetime import timedelta

from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentProductType,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.events import record_provider_event
from apps.payments.models import PaymentCheckoutSession, PaymentEntitlement, PaymentSubscription
from apps.payments.subscriptions import create_subscription_for_session

from .codes import get_driver_zone_material_entitlement_code


def ensure_related_school_service_orders(session: PaymentCheckoutSession) -> None:
    if session.product.product_type not in (
        PaymentProductType.COURSE_ENROLLMENT,
        PaymentProductType.SCHOOL_SERVICE,
    ):
        return

    from apps.schools.services.service_orders import (
        ensure_course_service_orders_for_session,
        ensure_school_service_order_for_session,
    )

    if session.product.product_type == PaymentProductType.SCHOOL_SERVICE:
        ensure_school_service_order_for_session(session)
    elif session.product.product_type == PaymentProductType.COURSE_ENROLLMENT:
        ensure_course_service_orders_for_session(session)


def get_extended_expiry(*, user, code: str, now, duration_days):
    """When a newly bought period ends, counted from the one already running.

    A learner who renewed before their access ran out used to lose the overlap:
    the new expiry was counted from the moment of payment, so buying thirty days
    with twenty-five still on the clock produced thirty, not fifty-five. Nothing
    revoked the old row, so access never dropped and nobody noticed; the learner
    simply paid twice for the same twenty-five days.

    So the clock starts at the later of now and the furthest active expiry for
    this same code. A price without a duration is lifetime access and has no
    expiry to compute, and a lapsed period starts today.
    """
    if not duration_days:
        return None

    furthest = (
        PaymentEntitlement.objects.filter(
            user=user,
            code=code,
            status=PaymentEntitlementStatus.ACTIVE,
            expires_at__gt=now,
        )
        .order_by("-expires_at")
        .values_list("expires_at", flat=True)
        .first()
    )

    return (furthest or now) + timedelta(days=duration_days)


def get_extended_subscription_period_end(*, user, product, now, duration_days):
    """The same overlap-preserving rule as ``get_extended_expiry``, for the
    subscription row itself (QA-CODE-001).

    Each renewal creates its own ``PaymentSubscription`` row (one per checkout
    session), so a row that always started its period at "now" ended before
    the entitlement it granted whenever the learner still had days on the
    clock: ``expire_subscription_period`` force-expires every entitlement of
    its session once its own period ends, so the earlier, wrongly-short
    period cut off entitlements whose own ``expires_at`` was still correct
    and still in the future.
    """
    if not duration_days:
        return None

    furthest = (
        PaymentSubscription.objects.filter(
            user=user,
            product=product,
            status=PaymentSubscriptionStatus.ACTIVE,
            current_period_end__gt=now,
        )
        .order_by("-current_period_end")
        .values_list("current_period_end", flat=True)
        .first()
    )

    return (furthest or now) + timedelta(days=duration_days)


def grant_entitlements_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    from apps.payments.promotions import redeem_promotions_for_session

    if session.access_granted:
        ensure_related_school_service_orders(session)
        return [
            *list(session.entitlements.all()),
            *redeem_promotions_for_session(session),
        ]

    product = session.product
    entitlements = []
    now = timezone.now()
    duration_days = session.price.duration_days if session.price_id else None

    if product.product_type == PaymentProductType.THEORY_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=get_extended_expiry(
                    user=session.user,
                    code=THEORY_ACCESS_ENTITLEMENT,
                    now=now,
                    duration_days=duration_days,
                ),
            )
        )
    elif product.product_type == PaymentProductType.PREMIUM_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=PREMIUM_ACCESS_ENTITLEMENT,
                label="Drively Premium",
                expires_at=get_extended_expiry(
                    user=session.user,
                    code=PREMIUM_ACCESS_ENTITLEMENT,
                    now=now,
                    duration_days=duration_days,
                ),
            )
        )
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=get_extended_expiry(
                    user=session.user,
                    code=THEORY_ACCESS_ENTITLEMENT,
                    now=now,
                    duration_days=duration_days,
                ),
            )
        )
    elif product.product_type == PaymentProductType.DRIVER_ZONE_MATERIAL:
        entitlements.append(
            create_entitlement(
                session=session,
                code=get_driver_zone_material_entitlement_code(session.source_id),
                label=session.source_label or "Materiał edukacyjny premium",
                expires_at=None,
            )
        )
    elif product.product_type == PaymentProductType.COURSE_ENROLLMENT and session.source_id:
        entitlements.append(
            create_entitlement(
                session=session,
                code=f"course.enrollment.{session.source_id}",
                label=session.source_label or "Zapis na kurs prawa jazdy",
                expires_at=None,
            )
        )
    elif product.product_type == PaymentProductType.SCHOOL_SERVICE:
        service_items = (session.metadata or {}).get("serviceItems") or []
        for item in service_items:
            service_uuid = str(item.get("uuid") or "")
            if not service_uuid:
                continue
            entitlements.append(
                create_entitlement(
                    session=session,
                    code=f"school.service.{service_uuid}",
                    label=item.get("name") or "Usługa dodatkowa szkoły",
                    expires_at=None,
                    metadata={
                        "sourceType": session.source_type,
                        "sourceId": service_uuid,
                        "checkoutSourceId": session.source_id,
                        "purchaseContext": item.get("purchaseContext") or "STANDALONE",
                        "quantity": int(item.get("quantity") or 1),
                    },
                )
            )
        if not entitlements and session.source_id:
            entitlements.append(
                create_entitlement(
                    session=session,
                    code=f"school.service.{session.source_id}",
                    label=session.source_label or "Usługa dodatkowa szkoły",
                    expires_at=None,
                )
            )

    ensure_related_school_service_orders(session)

    if entitlements:
        session.access_granted = True
        session.save(update_fields=("access_granted", "updated_at"))

    create_subscription_for_session(
        session=session,
        expires_at=get_extended_subscription_period_end(
            user=session.user,
            product=product,
            now=now,
            duration_days=duration_days,
        ),
    )
    entitlements.extend(redeem_promotions_for_session(session))

    return entitlements


def create_entitlement(
    *,
    session: PaymentCheckoutSession,
    code: str,
    label: str,
    expires_at,
    metadata: dict | None = None,
) -> PaymentEntitlement:
    entitlement_metadata = {
        "sourceType": session.source_type,
        "sourceId": session.source_id,
    }
    if metadata:
        entitlement_metadata.update(metadata)

    entitlement, created = PaymentEntitlement.objects.update_or_create(
        user=session.user,
        code=code,
        checkout_session=session,
        defaults={
            "product": session.product,
            "label": label,
            "status": PaymentEntitlementStatus.ACTIVE,
            "starts_at": session.completed_at or timezone.now(),
            "expires_at": expires_at,
            "grant_source": PaymentEntitlementGrantSource.CHECKOUT,
            "granted_by": None,
            "grant_reason": "",
            "grant_reference": session.provider_reference,
            "metadata": entitlement_metadata,
        },
    )
    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.ENTITLEMENT_GRANTED,
            event_id=(
                f"{session.provider_reference}:"
                f"{PaymentProviderEventType.ENTITLEMENT_GRANTED}:{code}"
            ),
            checkout_session=session,
            payload={
                "entitlementUuid": str(entitlement.uuid),
                "code": code,
                "expiresAt": (
                    entitlement.expires_at.isoformat() if entitlement.expires_at else None
                ),
            },
        )
    return entitlement
