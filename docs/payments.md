# Payments

Drively currently supports course-enrollment payments through an internal provider abstraction. The checkout flow is intentionally provider-neutral so a real gateway can be added later without changing the enrollment API shape.

A broader central payment-system backlog is tracked in `docs/payments-backlog.md`. It covers one-off purchases, subscriptions, theory-module paywalls, paid Driver Zone materials, platform commissions and future seller payouts.

## Current scope

The current implementation covers the initial payment required before a `CourseEnrollment` is created:

1. The student confirms checkout terms and policy.
2. The enrollment serializer calculates the final amount from the offer and selected extras.
3. The payment service calls the active provider through `BasePaymentProvider`.
4. The normalized result is persisted as `CoursePayment`.
5. A successful payment creates the enrollment and links the payment to it.
6. A failed payment keeps the payment record for audit/debugging but does not create the enrollment.

## Provider abstraction

Provider integration code lives in:

```text
apps/schools/services/payment_providers.py
```

The important contracts are:

- `PaymentProviderRequest` - checkout input passed to a provider,
- `PaymentProviderResult` - normalized result stored by Drively,
- `BasePaymentProvider` - interface for future provider implementations,
- `DemoPaymentProvider` - local/demo implementation used today,
- `create_course_enrollment_payment()` - domain helper used by checkout.

`CoursePayment.provider` is now a provider code instead of a hard-coded mock marker. Supported codes are:

- `DEMO` - local/demo provider used for development and manual tests,
- `MANUAL` - reserved for future staff-recorded payments,
- `EXTERNAL` - reserved for future external gateway integrations.

## Demo scenarios

The public checkout UI does not expose provider controls. For development and tests, the enrollment API accepts an optional `paymentScenario` field:

```json
{
  "paymentScenario": "failure"
}
```

Supported values:

- `success` - creates a successful demo payment,
- `failure` - creates a failed demo payment and rejects enrollment.

If the field is omitted, `success` is used.

## Future provider integration

A real provider should be added by implementing `BasePaymentProvider` and selecting it in `get_course_enrollment_payment_provider()`. The provider should return only normalized data in `PaymentProviderResult`; gateway-specific payloads should be stored in a separate audit/event model if needed instead of leaking into enrollment serializers.

Future work may add:

- external payment sessions and redirect URLs,
- webhooks,
- manual reconciliation,
- installments,
- invoices,
- refunds and corrections.
