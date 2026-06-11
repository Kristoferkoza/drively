from dataclasses import dataclass
from decimal import Decimal

from django.db import models
from django.utils import timezone

from .choices import PaymentProvider
from .models import PaymentCommissionPolicy, PaymentProduct, PaymentProviderFeePolicy
from .money import calculate_platform_fee


@dataclass(frozen=True)
class CommissionCalculation:
    policy: PaymentCommissionPolicy | None
    rate: Decimal
    fixed_fee_amount: int
    min_fee_amount: int
    max_fee_amount: int | None
    platform_fee_amount: int
    seller_amount: int

    @property
    def snapshot(self) -> dict:
        return {
            "policyCode": self.policy.code if self.policy else "",
            "policyName": self.policy.name if self.policy else "",
            "rate": str(self.rate),
            "fixedFeeAmount": self.fixed_fee_amount,
            "minFeeAmount": self.min_fee_amount,
            "maxFeeAmount": self.max_fee_amount,
        }


@dataclass(frozen=True)
class ProviderFeeCalculation:
    policy: PaymentProviderFeePolicy | None
    rate: Decimal
    fixed_fee_amount: int
    min_fee_amount: int
    max_fee_amount: int | None
    provider_fee_amount: int

    @property
    def snapshot(self) -> dict:
        return {
            "policyCode": self.policy.code if self.policy else "",
            "policyName": self.policy.name if self.policy else "",
            "provider": self.policy.provider if self.policy else PaymentProvider.DEMO,
            "rate": str(self.rate),
            "fixedFeeAmount": self.fixed_fee_amount,
            "minFeeAmount": self.min_fee_amount,
            "maxFeeAmount": self.max_fee_amount,
        }


def resolve_commission_policy(
    *,
    product: PaymentProduct,
    source_type: str = "",
    source_id: str = "",
    at=None,
) -> PaymentCommissionPolicy | None:
    current_time = at or timezone.now()
    policies = (
        PaymentCommissionPolicy.objects.filter(is_active=True)
        .filter(models.Q(starts_at__lte=current_time))
        .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=current_time))
        .filter(models.Q(product_type="") | models.Q(product_type=product.product_type))
        .filter(models.Q(source_type="") | models.Q(source_type=source_type))
        .filter(models.Q(source_id="") | models.Q(source_id=source_id))
    )

    def policy_score(policy: PaymentCommissionPolicy) -> tuple[int, int, int, int]:
        source_id_score = 1 if policy.source_id and policy.source_id == source_id else 0
        source_type_score = (
            1 if policy.source_type and policy.source_type == source_type else 0
        )
        product_score = 1 if policy.product_type == product.product_type else 0
        return (source_id_score, source_type_score, product_score, policy.priority)

    return max(policies, key=policy_score, default=None)


def calculate_commission(
    *,
    amount: int,
    product: PaymentProduct,
    commission_rate: Decimal | None = None,
    source_type: str = "",
    source_id: str = "",
) -> CommissionCalculation:
    policy = resolve_commission_policy(
        product=product,
        source_type=source_type,
        source_id=source_id,
    )
    rate = policy.rate if policy is not None else commission_rate or Decimal("0.00")
    fixed_fee_amount = policy.fixed_fee_amount if policy is not None else 0
    min_fee_amount = policy.min_fee_amount if policy is not None else 0
    max_fee_amount = policy.max_fee_amount if policy is not None else None

    platform_fee_amount = calculate_platform_fee(amount, rate) + fixed_fee_amount
    if min_fee_amount:
        platform_fee_amount = max(platform_fee_amount, min_fee_amount)
    if max_fee_amount is not None:
        platform_fee_amount = min(platform_fee_amount, max_fee_amount)
    platform_fee_amount = min(platform_fee_amount, amount)

    return CommissionCalculation(
        policy=policy,
        rate=rate,
        fixed_fee_amount=fixed_fee_amount,
        min_fee_amount=min_fee_amount,
        max_fee_amount=max_fee_amount,
        platform_fee_amount=platform_fee_amount,
        seller_amount=amount - platform_fee_amount,
    )


def resolve_provider_fee_policy(
    *,
    product: PaymentProduct,
    provider: str = PaymentProvider.DEMO,
    source_type: str = "",
    source_id: str = "",
    at=None,
) -> PaymentProviderFeePolicy | None:
    current_time = at or timezone.now()
    policies = (
        PaymentProviderFeePolicy.objects.filter(is_active=True)
        .filter(models.Q(starts_at__lte=current_time))
        .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=current_time))
        .filter(models.Q(provider="") | models.Q(provider=provider))
        .filter(models.Q(product_type="") | models.Q(product_type=product.product_type))
        .filter(models.Q(source_type="") | models.Q(source_type=source_type))
        .filter(models.Q(source_id="") | models.Q(source_id=source_id))
    )

    def policy_score(policy: PaymentProviderFeePolicy) -> tuple[int, int, int, int, int]:
        source_id_score = 1 if policy.source_id and policy.source_id == source_id else 0
        source_type_score = (
            1 if policy.source_type and policy.source_type == source_type else 0
        )
        product_score = 1 if policy.product_type == product.product_type else 0
        provider_score = 1 if policy.provider == provider else 0
        return (
            source_id_score,
            source_type_score,
            product_score,
            provider_score,
            policy.priority,
        )

    return max(policies, key=policy_score, default=None)


def calculate_provider_fee(
    *,
    amount: int,
    product: PaymentProduct,
    provider: str = PaymentProvider.DEMO,
    source_type: str = "",
    source_id: str = "",
) -> ProviderFeeCalculation:
    policy = resolve_provider_fee_policy(
        product=product,
        provider=provider,
        source_type=source_type,
        source_id=source_id,
    )
    rate = policy.rate if policy is not None else Decimal("0.00")
    fixed_fee_amount = policy.fixed_fee_amount if policy is not None else 0
    min_fee_amount = policy.min_fee_amount if policy is not None else 0
    max_fee_amount = policy.max_fee_amount if policy is not None else None

    provider_fee_amount = calculate_platform_fee(amount, rate) + fixed_fee_amount
    if min_fee_amount:
        provider_fee_amount = max(provider_fee_amount, min_fee_amount)
    if max_fee_amount is not None:
        provider_fee_amount = min(provider_fee_amount, max_fee_amount)
    provider_fee_amount = min(provider_fee_amount, amount)

    return ProviderFeeCalculation(
        policy=policy,
        rate=rate,
        fixed_fee_amount=fixed_fee_amount,
        min_fee_amount=min_fee_amount,
        max_fee_amount=max_fee_amount,
        provider_fee_amount=provider_fee_amount,
    )
