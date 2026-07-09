"""Payment provider abstractions for course enrollment checkout.

The application currently ships with a demo provider so local development and
manual tests can exercise successful and failed payments without an external
operator. Real payment gateways should implement the same interface and return a
``PaymentProviderResult`` consumed by the enrollment flow.
"""

import uuid
from dataclasses import dataclass
from enum import StrEnum

from django.utils import timezone

from ..models import CoursePayment, CoursePaymentProvider, CoursePaymentStatus


class PaymentScenario(StrEnum):
    """Demo/test scenarios supported by the built-in payment provider."""

    SUCCESS = "success"
    FAILURE = "failure"

    @classmethod
    def choices(cls):
        return tuple((scenario.value, scenario.value) for scenario in cls)


@dataclass(frozen=True)
class PaymentProviderRequest:
    """Input passed from a checkout flow to a payment provider."""

    user: object
    course_offer: object
    amount: int
    scenario: PaymentScenario = PaymentScenario.SUCCESS


@dataclass(frozen=True)
class PaymentProviderResult:
    """Normalized payment result stored by Drivingo after provider processing."""

    provider: str
    provider_reference: str
    status: str
    failure_reason: str = ""
    paid_at: object | None = None


class BasePaymentProvider:
    """Base contract for payment providers used by checkout flows."""

    provider_code: str

    def process_course_enrollment_payment(
        self,
        request: PaymentProviderRequest,
    ) -> PaymentProviderResult:
        raise NotImplementedError


class DemoPaymentProvider(BasePaymentProvider):
    """Deterministic local provider used until a real gateway is integrated."""

    provider_code = CoursePaymentProvider.DEMO

    def process_course_enrollment_payment(
        self,
        request: PaymentProviderRequest,
    ) -> PaymentProviderResult:
        if request.scenario == PaymentScenario.FAILURE:
            return PaymentProviderResult(
                provider=self.provider_code,
                provider_reference=self._build_provider_reference(),
                status=CoursePaymentStatus.FAILED,
                failure_reason="Płatność testowa została odrzucona.",
            )

        return PaymentProviderResult(
            provider=self.provider_code,
            provider_reference=self._build_provider_reference(),
            status=CoursePaymentStatus.SUCCEEDED,
            paid_at=timezone.now(),
        )

    @staticmethod
    def _build_provider_reference():
        now = timezone.now().strftime("%Y%m%d%H%M%S")
        suffix = uuid.uuid4().hex[:8].upper()
        return f"DEMO-{now}-{suffix}"


def get_course_enrollment_payment_provider() -> BasePaymentProvider:
    """Return the active payment provider for course enrollment checkout."""

    return DemoPaymentProvider()


def normalize_payment_scenario(value) -> PaymentScenario:
    """Convert an optional API scenario value into a supported scenario."""

    if value in (None, ""):
        return PaymentScenario.SUCCESS
    return PaymentScenario(value)


def create_course_enrollment_payment(
    *,
    user,
    course_offer,
    amount: int,
    scenario: PaymentScenario,
) -> CoursePayment:
    """Process and persist a payment for course enrollment checkout."""

    provider = get_course_enrollment_payment_provider()
    result = provider.process_course_enrollment_payment(
        PaymentProviderRequest(
            user=user,
            course_offer=course_offer,
            amount=amount,
            scenario=scenario,
        )
    )

    return CoursePayment.objects.create(
        user=user,
        course_offer=course_offer,
        amount=amount,
        provider=result.provider,
        provider_reference=result.provider_reference,
        status=result.status,
        failure_reason=result.failure_reason,
        paid_at=result.paid_at,
    )
