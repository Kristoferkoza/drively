from django.db import models
from django.utils import timezone

from apps.payments.choices import PaymentEntitlementGrantSource, PaymentEntitlementStatus
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement


def active_entitlement_filter(now):
    return models.Q(expires_at__isnull=True) | models.Q(expires_at__gt=now)


def entitlement_is_active(entitlement, now) -> bool:
    """The status plus ``active_entitlement_filter``, for one row already loaded.

    Only an expiring subscription moves the status to EXPIRED, so a grant past its end still says ACTIVE.
    """
    return entitlement.status == PaymentEntitlementStatus.ACTIVE and (
        entitlement.expires_at is None or entitlement.expires_at > now
    )


def get_active_entitlement_codes(user) -> set[str]:
    # Nobody signed in owns nothing, which is an answer rather than an error:
    # the driver zone serves anonymous readers through the same serializer
    # context, and filtering on an AnonymousUser raises.
    if user is None or not user.is_authenticated:
        return set()

    now = timezone.now()
    return set(
        PaymentEntitlement.objects.filter(
            user=user,
            status=PaymentEntitlementStatus.ACTIVE,
        )
        .filter(active_entitlement_filter(now))
        .values_list("code", flat=True)
    )


def user_has_active_entitlement(user, *codes: str) -> bool:
    if not codes:
        return False

    now = timezone.now()
    return (
        PaymentEntitlement.objects.filter(
            user=user,
            code__in=codes,
            status=PaymentEntitlementStatus.ACTIVE,
        )
        .filter(active_entitlement_filter(now))
        .exists()
    )


def get_furthest_entitlement_expiry(user, *codes: str):
    """When the learner's access to these codes ends, or None if it does not.

    None is either no entitlement or a lifetime one, so ask about access separately.
    """
    if user is None or not user.is_authenticated:
        return None

    now = timezone.now()
    rows = PaymentEntitlement.objects.filter(
        user=user,
        code__in=codes,
        status=PaymentEntitlementStatus.ACTIVE,
    ).filter(active_entitlement_filter(now))

    # A lifetime row outranks any date: access does not end.
    if rows.filter(expires_at__isnull=True).exists():
        return None

    return rows.order_by("-expires_at").values_list("expires_at", flat=True).first()


def get_school_granted_expiry(user, code: str, school_uuid):
    """When the access one school opened for this learner ends, or None when none of it still runs."""
    return (
        PaymentEntitlement.objects.filter(
            user=user,
            code=code,
            status=PaymentEntitlementStatus.ACTIVE,
            grant_source=PaymentEntitlementGrantSource.SCHOOL,
            metadata__sourceId=str(school_uuid),
            expires_at__gt=timezone.now(),
        )
        .order_by("-expires_at")
        .values_list("expires_at", flat=True)
        .first()
    )


def user_has_theory_access(user) -> bool:
    return user_has_active_entitlement(
        user,
        THEORY_ACCESS_ENTITLEMENT,
        PREMIUM_ACCESS_ENTITLEMENT,
    )
