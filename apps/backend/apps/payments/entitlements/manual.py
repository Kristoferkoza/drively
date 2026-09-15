from django.db import transaction
from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentProvider,
    PaymentProviderEventType,
)
from apps.payments.events import record_provider_event
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentEntitlement, PaymentProduct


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
            "expiresAt": entitlement.expires_at.isoformat() if entitlement.expires_at else None,
        },
    )
    return entitlement


@transaction.atomic
def grant_school_entitlement(
    *,
    user,
    code: str,
    label: str,
    school_uuid,
    expires_at,
    granted_by,
    reason: str,
    metadata: dict,
) -> PaymentEntitlement:
    """Open one school's access, or move the end of the one it already opened.

    One row per school per learner: a second click that stacked another active row made the grant audit count the same access twice.
    """
    current = (
        PaymentEntitlement.objects.select_for_update()
        .filter(
            user=user,
            code=code,
            status=PaymentEntitlementStatus.ACTIVE,
            grant_source=PaymentEntitlementGrantSource.SCHOOL,
            metadata__sourceId=str(school_uuid),
        )
        .order_by("-expires_at")
        .first()
    )
    if current is None:
        return grant_manual_entitlement(
            user=user,
            code=code,
            label=label,
            expires_at=expires_at,
            granted_by=granted_by,
            reason=reason,
            grant_source=PaymentEntitlementGrantSource.SCHOOL,
            # The school itself, not only the person who clicked: `granted_by`
            # stops answering the day that account is deactivated.
            metadata={"sourceType": "school", "sourceId": str(school_uuid), **metadata},
        )

    if expires_at <= timezone.now():
        raise PaymentCheckoutError(
            "Data wygaśnięcia dostępu musi być późniejsza niż początek dostępu."
        )
    current.expires_at = expires_at
    current.label = label
    current.granted_by = granted_by
    current.grant_reason = reason.strip()[:255]
    current.save(update_fields=("expires_at", "label", "granted_by", "grant_reason", "updated_at"))
    return current


def revoke_school_granted_entitlements(*, user, code: str, school_uuid, revoked_by=None) -> int:
    """Take back what one school opened, and leave every other grant alone.

    The filter is the grant source and the school stamped into the grant, never the code alone, and it revokes rather than deletes: the row is how the school proves what it opened and when it took it back.
    """
    now = timezone.now()
    entitlements = list(
        PaymentEntitlement.objects.filter(
            user=user,
            code=code,
            status=PaymentEntitlementStatus.ACTIVE,
            grant_source=PaymentEntitlementGrantSource.SCHOOL,
            metadata__sourceId=str(school_uuid),
        )
    )

    for entitlement in entitlements:
        metadata = dict(entitlement.metadata or {})
        metadata["revokedBy"] = "school"
        metadata["revokedAt"] = now.isoformat()
        if revoked_by is not None:
            metadata["revokedById"] = revoked_by.id
        entitlement.status = PaymentEntitlementStatus.REVOKED
        entitlement.metadata = metadata
        entitlement.save(update_fields=("status", "metadata", "updated_at"))

    return len(entitlements)
