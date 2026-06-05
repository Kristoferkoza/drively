# School finances

The finance module currently provides a payments overview for course enrollments. It reads normalized `CoursePayment` records created by the payment provider layer and is intentionally not a full invoicing or installment module yet.

## Current scope

- list course payments,
- show payment status,
- calculate monthly sums,
- calculate sums per category,
- show outstanding amounts,
- export CSV,
- filter by student, category, status, and date.

The payments table is paginated with the shared `limit`/`offset` query
parameters. Summary cards, monthly revenue and category totals are calculated
for the whole filtered result set, while `payments` contains only the current
page and `paymentsTotalCount` contains the filtered count used by the frontend
pagination. CSV export intentionally ignores pagination and exports the whole
filtered result set.

## Enrollment and payment assumption

The current course lifecycle assumes enrollment is created after successful payment. Because of this, payment status is not used as a readiness condition.

Course checkout persists payments through the provider abstraction documented in [Payments](payments.md). Finance views consume the normalized records and can still show failed or missing payments for reporting, data audits and future compatibility with installments or invoices.

## Payment statuses

- `SUCCEEDED` — payment completed.
- `FAILED` — payment failed.
- `MISSING` — no payment record for the enrollment.

`MISSING` is useful for data audits and future payment flows, even if the intended lifecycle creates enrollments only after payment.

## API ownership

- `api/finances.py` — HTTP endpoints and CSV response.
- `selectors/finances.py` — enrollment/payment query filters.
- `services/payments.py` — overview and CSV building.
- `services/payment_providers.py` — provider abstraction for checkout payment processing.

## Future work

- invoices,
- installments,
- payment schedule,
- manual payment reconciliation,
- export formats beyond CSV.
