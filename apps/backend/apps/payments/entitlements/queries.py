from django.db import models
from django.utils import timezone

from apps.payments.choices import PaymentEntitlementStatus
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement


def active_entitlement_filter(now):
    return models.Q(expires_at__isnull=True) | models.Q(expires_at__gt=now)


def get_active_entitlement_codes(user) -> set[str]:
    # Nobody signed in owns nothing, which is an answer rather than an error.
    # Since L26-DZ-04 the driver zone content endpoints serve anonymous readers,
    # and they build the same serializer context as the signed-in ones; filtering
    # on an AnonymousUser raises instead of returning empty.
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

    None means one of two different things and the caller must not confuse them:
    no entitlement at all, or a lifetime one. Ask about access separately.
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


def user_has_theory_access(user) -> bool:
    return user_has_active_entitlement(
        user,
        THEORY_ACCESS_ENTITLEMENT,
        PREMIUM_ACCESS_ENTITLEMENT,
    )
