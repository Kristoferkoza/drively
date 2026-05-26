# School finances

The finance module currently provides a payments overview for course enrollments. It is intentionally not a full invoicing or installment module yet.

## Current scope

- list course payments,
- show payment status,
- calculate monthly sums,
- calculate sums per category,
- show outstanding amounts,
- export CSV,
- filter by student, category, status, and date.

## Enrollment and payment assumption

The current course lifecycle assumes enrollment is created after successful payment. Because of this, payment status is not used as a readiness condition.

Finance views can still show payment records and summaries, especially for reporting and future compatibility with installments or invoices.

## Payment statuses

- `SUCCEEDED` — payment completed.
- `FAILED` — payment failed.
- `MISSING` — no payment record for the enrollment.

`MISSING` is useful for data audits and future payment flows, even if the intended lifecycle creates enrollments only after payment.

## API ownership

- `api/finances.py` — HTTP endpoints and CSV response.
- `selectors/finances.py` — enrollment/payment query filters.
- `services/payments.py` — overview and CSV building.

## Future work

- invoices,
- installments,
- payment schedule,
- manual payment reconciliation,
- export formats beyond CSV.
