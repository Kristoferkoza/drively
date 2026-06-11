from datetime import timedelta

from django.db import models
from django.utils import timezone

from .choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentProductType,
    PaymentProvider,
    PaymentProviderEventType,
)
from .constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from .events import record_provider_event
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutSession, PaymentEntitlement, PaymentProduct
from .subscriptions import create_subscription_for_session


def grant_entitlements_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    from .promotions import redeem_promotions_for_session

    if session.access_granted:
        return [
            *list(session.entitlements.all()),
            *redeem_promotions_for_session(session),
        ]

    product = session.product
    entitlements = []
    now = timezone.now()
    duration_days = session.price.duration_days if session.price_id else None
    expires_at = now + timedelta(days=duration_days) if duration_days else None

    if product.product_type == PaymentProductType.THEORY_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=expires_at,
            )
        )
    elif product.product_type == PaymentProductType.PREMIUM_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=PREMIUM_ACCESS_ENTITLEMENT,
                label="Drively Premium",
                expires_at=expires_at,
            )
        )
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=expires_at,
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

    if entitlements:
        session.access_granted = True
        session.save(update_fields=("access_granted", "updated_at"))

    create_subscription_for_session(session=session, expires_at=expires_at)
    entitlements.extend(redeem_promotions_for_session(session))

    return entitlements


def create_entitlement(
    *,
    session: PaymentCheckoutSession,
    code: str,
    label: str,
    expires_at,
) -> PaymentEntitlement:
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
            "metadata": {"sourceType": session.source_type, "sourceId": session.source_id},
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
                    entitlement.expires_at.isoformat()
                    if entitlement.expires_at
                    else None
                ),
            },
        )
    return entitlement


def grant_manual_entitlement(
    *,
    user,
    code: str,
    label: str,
    product: PaymentProduct | None = None,
    starts_at=None,
    expires_at=None,
    granted_by=None,
    reason: str = "",
    reference: str = "",
    metadata: dict | None = None,
    grant_source: str = PaymentEntitlementGrantSource.MANUAL,
) -> PaymentEntitlement:
    current_time = timezone.now()
    starts_at = starts_at or current_time
    if expires_at is not None and expires_at <= starts_at:
        raise PaymentCheckoutError(
            "Data wygaśnięcia dostępu musi być późniejsza niż początek dostępu."
        )

    entitlement = PaymentEntitlement.objects.create(
        user=user,
        product=product,
        checkout_session=None,
        code=code,
        label=label,
        status=PaymentEntitlementStatus.ACTIVE,
        grant_source=grant_source,
        granted_by=granted_by,
        grant_reason=reason.strip()[:255],
        grant_reference=reference.strip()[:120],
        starts_at=starts_at,
        expires_at=expires_at,
        metadata={
            "manualGrant": True,
            "source": grant_source,
            **(metadata or {}),
        },
    )
    event_reference = entitlement.grant_reference or str(entitlement.uuid)
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.ENTITLEMENT_GRANTED,
        event_id=(
            f"MANUAL:{event_reference}:{entitlement.uuid}:"
            f"{PaymentProviderEventType.ENTITLEMENT_GRANTED}"
        ),
        payload={
            "entitlementUuid": str(entitlement.uuid),
            "userId": entitlement.user_id,
            "code": entitlement.code,
            "label": entitlement.label,
            "grantSource": entitlement.grant_source,
            "grantReason": entitlement.grant_reason,
            "grantReference": entitlement.grant_reference,
            "grantedById": entitlement.granted_by_id,
            "startsAt": entitlement.starts_at.isoformat(),
            "expiresAt": entitlement.expires_at.isoformat()
            if entitlement.expires_at
            else None,
        },
    )
    return entitlement


def get_driver_zone_material_entitlement_code(source_id: str) -> str:
    return f"driver_zone.material.{source_id}"


def get_active_entitlement_codes(user) -> set[str]:
    now = timezone.now()
    return set(
        PaymentEntitlement.objects.filter(
            user=user,
            status=PaymentEntitlementStatus.ACTIVE,
        )
        .filter(models_active_entitlement_filter(now))
        .values_list("code", flat=True)
    )


def models_active_entitlement_filter(now):
    return models.Q(expires_at__isnull=True) | models.Q(expires_at__gt=now)


def user_has_active_entitlement(user, *codes: str) -> bool:
    if not codes:
        return False

    now = timezone.now()
    return PaymentEntitlement.objects.filter(
        user=user,
        code__in=codes,
        status=PaymentEntitlementStatus.ACTIVE,
    ).filter(models_active_entitlement_filter(now)).exists()


def user_has_theory_access(user) -> bool:
    return user_has_active_entitlement(
        user,
        THEORY_ACCESS_ENTITLEMENT,
        PREMIUM_ACCESS_ENTITLEMENT,
    )


def user_has_driver_zone_material_access(
    user,
    source_id: str,
    *,
    premium_included: bool,
) -> bool:
    entitlement_codes = [get_driver_zone_material_entitlement_code(source_id)]
    if premium_included:
        entitlement_codes.append(PREMIUM_ACCESS_ENTITLEMENT)

    return user_has_active_entitlement(user, *entitlement_codes)


def get_theory_free_exam_attempts_remaining(user, *, today=None) -> int:
    if user_has_theory_access(user):
        return 999

    from apps.theory.models import ExamSession

    current_day = today or timezone.localdate()
    used_attempts = ExamSession.objects.filter(
        user=user,
        started_at__date=current_day,
    ).count()
    return max(0, 1 - used_attempts)


def get_theory_access_status(user) -> dict:
    has_access = user_has_theory_access(user)
    remaining = get_theory_free_exam_attempts_remaining(user)
    return {
        "hasTheoryAccess": has_access,
        "hasPremiumAccess": user_has_active_entitlement(user, PREMIUM_ACCESS_ENTITLEMENT),
        "freeExamAttemptsPerDay": 1,
        "freeExamAttemptsRemainingToday": remaining if not has_access else 999,
        "canCreateExamSession": has_access or remaining > 0,
    }
