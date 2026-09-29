from dataclasses import dataclass
from decimal import Decimal
from typing import Any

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


def _resolve_fee_policy(model, *, product, source_type, source_id, at, provider=None):
    """The best matching active policy; ``provider=None`` means the model has no provider dimension."""
    current_time = at or timezone.now()
    policies = (
        model.objects.filter(is_active=True)
        .filter(models.Q(starts_at__lte=current_time))
        .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=current_time))
        .filter(models.Q(product_type="") | models.Q(product_type=product.product_type))
        .filter(models.Q(source_type="") | models.Q(source_type=source_type))
        .filter(models.Q(source_id="") | models.Q(source_id=source_id))
    )
    if provider is not None:
        policies = policies.filter(models.Q(provider="") | models.Q(provider=provider))

    def policy_score(policy) -> tuple[int, ...]:
        score: tuple[int, ...] = (
            1 if policy.source_id and policy.source_id == source_id else 0,
            1 if policy.source_type and policy.source_type == source_type else 0,
            1 if policy.product_type == product.product_type else 0,
        )
        if provider is not None:
            score += (1 if policy.provider == provider else 0,)
        return (*score, policy.priority)

    return max(policies, key=policy_score, default=None)


def _apply_fee_policy(policy, amount: int, fallback_rate: Decimal) -> tuple[dict, int]:
    """The policy's terms and the fee they give on ``amount``, never more than the amount."""
    terms: dict[str, Any] = {
        "rate": policy.rate if policy is not None else fallback_rate,
        "fixed_fee_amount": policy.fixed_fee_amount if policy is not None else 0,
        "min_fee_amount": policy.min_fee_amount if policy is not None else 0,
        "max_fee_amount": policy.max_fee_amount if policy is not None else None,
    }
    fee_amount = calculate_platform_fee(amount, terms["rate"]) + terms["fixed_fee_amount"]
    if terms["min_fee_amount"]:
        fee_amount = max(fee_amount, terms["min_fee_amount"])
    if terms["max_fee_amount"] is not None:
        fee_amount = min(fee_amount, terms["max_fee_amount"])
    return terms, min(fee_amount, amount)


def resolve_commission_policy(
    *,
    product: PaymentProduct,
    source_type: str = "",
    source_id: str = "",
    at=None,
) -> PaymentCommissionPolicy | None:
    return _resolve_fee_policy(
        PaymentCommissionPolicy,
        product=product,
        source_type=source_type,
        source_id=source_id,
        at=at,
    )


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
    terms, platform_fee_amount = _apply_fee_policy(
        policy, amount, commission_rate or Decimal("0.00")
    )
    return CommissionCalculation(
        policy=policy,
        **terms,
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
    return _resolve_fee_policy(
        PaymentProviderFeePolicy,
        product=product,
        source_type=source_type,
        source_id=source_id,
        at=at,
        provider=provider,
    )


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
    terms, provider_fee_amount = _apply_fee_policy(policy, amount, Decimal("0.00"))
    return ProviderFeeCalculation(policy=policy, **terms, provider_fee_amount=provider_fee_amount)
