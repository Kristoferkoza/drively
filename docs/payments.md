# Payments

The frontend checkout remains provider-neutral. The public payment page does not expose a provider selector or demo controls; it submits the student's course selection and consent state to the backend enrollment endpoint.

A broader frontend payment backlog is tracked in `docs/payments-backlog.md`. It covers reusable checkout UI, theory paywalls, subscription plan pages, premium access, paid Driver Zone materials, user billing views and school/author settlement screens.

## Course checkout flow

The checkout page lives under:

```text
src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/
```

The main server action is:

```text
createCourseEnrollmentAction
```

It posts to:

```text
POST /api/v1/schools/course-offers/{course_uuid}/enroll/
```

Required payload fields:

- `selectedInstructorUuid`,
- `selectedExtraUuids`,
- `acceptedTerms`,
- `acceptedPolicy`.

The backend calculates the final price, processes the payment through its provider abstraction, and creates the enrollment only after a successful payment.

## Demo/test scenario support

The server action schema accepts an optional `paymentScenario` value for tests and demo tooling:

- `success`,
- `failure`.

The production checkout component does not pass this field. When omitted, the backend uses the successful default scenario of the active provider.

## Response handling

A successful response may contain a payment provider reference. The checkout page forwards it to the success screen as a query param so the student can see the confirmation reference.

Failed payments are returned as normal API validation errors and shown through the same toast path as other checkout errors.

## Future work

Future frontend payment work should keep browser components independent from provider-specific payloads. External gateway sessions, redirect URLs or hosted checkout links should be represented by backend-defined response fields and handled in a small checkout boundary instead of leaking provider details into course pages.
