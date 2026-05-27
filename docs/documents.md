# Course candidate documents

The documents module tracks required course-candidate documents and uploaded files.
It is used by the student course view and by the school work panel.

## Models

Documents are represented by `CourseDocument` and belong to a `CourseEnrollment`.

Important `CourseDocument` fields:

- document type,
- workflow status,
- optional document number,
- school note,
- verifier,
- verification date.

Uploaded files are represented by `CourseDocumentAttachment`. Attachments belong to a
single `CourseDocument` and store:

- uploaded file,
- original filename,
- MIME type,
- file size,
- uploader,
- upload timestamp.

A document can have multiple attachments. The newest attachment is treated as the
current file in the UI, while the full attachment history remains available for audit
and future review flows.

## Required document types

The system can require:

- `PKK` — driving candidate profile,
- `MEDICAL_CERTIFICATE` — medical certificate,
- `GUARDIAN_CONSENT` — parent or guardian consent for minors,
- `PSYCHOLOGICAL_CERTIFICATE` — psychological certificate for categories that require it.

Required documents are derived from the enrollment, license category, and candidate data.

## Statuses

- `MISSING` — not delivered yet.
- `RECEIVED` — delivered manually, but not finally accepted.
- `PENDING` — uploaded and waiting for school verification.
- `NEEDS_CORRECTION` — delivered but requires correction.
- `ACCEPTED` — accepted by the school.
- `REJECTED` — rejected by the school.

Uploading a file sets the document status to `PENDING` and clears previous verification
metadata. Final verification is still performed by school staff through the document
status update endpoint.

## Upload constraints

The first implementation stores files on Django storage configured by `MEDIA_ROOT` and
`MEDIA_URL`.

Supported upload types:

- PDF,
- JPG/JPEG,
- PNG,
- WEBP.

The maximum file size is 10 MB.

## Readiness synchronization

Accepted documents update course readiness through `apps/schools/services/readiness.py`.
New code should not update readiness flags directly from document views or serializers.

Uploading a file does not mark a requirement as completed. The document becomes
`PENDING`, and readiness is only completed after staff changes the status to `ACCEPTED`.

## Student workflow

1. Student enrolls after payment.
2. Required documents are ensured for the enrollment.
3. Student uploads a file for a required document from the course details page.
4. The document becomes `PENDING`.
5. School staff reviews the file and accepts, rejects, or requests correction.
6. Accepted documents synchronize readiness.

## School workflow

1. School opens the documents module or a student detail page.
2. School can upload a file on behalf of the student if the file was received offline.
3. School verifies the newest attachment and updates the document status.
4. Staff notes and document numbers remain stored on `CourseDocument`.

## API ownership

Backend code is split by layer:

- `api/documents.py` — HTTP endpoints,
- `serializers/documents.py` — document, attachment and upload validation serializers,
- `selectors/documents.py` — list and filter documents,
- `services/documents.py` — ensure documents and attach uploaded files,
- `services/readiness.py` — synchronize readiness.
