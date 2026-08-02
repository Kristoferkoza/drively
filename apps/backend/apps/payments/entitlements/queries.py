from django.db import models
from django.utils import timezone

from apps.payments.choices import PaymentEntitlementStatus
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement

from .codes import get_driver_zone_material_entitlement_code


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
