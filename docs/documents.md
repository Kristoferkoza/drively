# Course candidate documents

The documents module tracks required documents for a course candidate. It does not upload files yet; it stores document metadata and workflow status.

## Model

Documents are represented by `CourseDocument` and belong to a `CourseEnrollment`.

Important fields:

- document type,
- status,
- optional document number,
- note,
- verifier,
- verification date.

## Required document types

The system can require:

- `PKK` — driving candidate profile,
- `MEDICAL_CERTIFICATE` — medical certificate,
- `GUARDIAN_CONSENT` — parent or guardian consent for minors,
- `PSYCHOLOGICAL_CERTIFICATE` — psychological certificate for categories that require it.

Required documents are derived from the enrollment, license category, and candidate data.

## Statuses

- `MISSING` — not delivered yet.
- `RECEIVED` — delivered but not finally accepted.
- `NEEDS_CORRECTION` — delivered but requires correction.
- `ACCEPTED` — accepted by the school.

## Readiness synchronization

Accepted documents update course readiness through `apps/schools/services/readiness.py`. New code should not update readiness flags directly from document views or serializers.

## School workflow

1. Student enrolls after payment.
2. Required documents are ensured for the enrollment.
3. School marks each document as received, needs correction, or accepted.
4. Accepted documents synchronize readiness.
5. Student profile shows current document state.

## API ownership

Backend code is split by layer:

- `api/documents.py` — HTTP endpoints,
- `selectors/documents.py` — list and filter documents,
- `services/documents.py` — ensure/update document state,
- `services/readiness.py` — synchronize readiness.
