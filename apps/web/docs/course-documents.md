# Course documents

The frontend supports course document upload in two places:

- student course details: `/moje-kursy/[uuid]`,
- school `Kursanci > Dokumenty` tab and student details: `/szkoly/[uuid]/kursanci/dokumenty` and `/szkoly/[uuid]/kursanci/[courseuuid]`.

## Data contract

Document data is parsed by `src/lib/course-readiness/schemas.ts`.

Each document contains:

- workflow status,
- optional document number,
- school note,
- verification metadata,
- `attachments`,
- `latestAttachment`.

The newest attachment is displayed as the current file. The backend keeps the full
attachment history.

## Upload behavior

Uploads use multipart form data and are sent through `api.postForm()`.

Supported UI constraints:

- PDF,
- JPG/JPEG,
- PNG,
- WEBP,
- maximum backend-enforced size: 10 MB.

Uploading a file sets the document status to `PENDING`. It does not mark the readiness
item as completed. A school staff member must verify the file and set the document to
`ACCEPTED`.

## Components

- `CourseDocumentUploadForm` is the shared upload form used by student and school views.
- `CourseReadinessCard` can receive `uploadDocumentAction` to render upload controls for
  non-accepted documents. The card composes smaller `readiness-card/*` presentation
  components for checklist items, document rows, school notes and status icons.
- `DocumentsTable` shows the newest uploaded file and lets authorized staff upload a file
  on behalf of a student.
- Document status badges should use `DocumentStatusBadge` from `src/components/status`, with labels and variants from `src/lib/status/documents.ts`, instead of rendering raw API status values or route-local maps.

## Server actions

- Student upload: `uploadMyCourseDocumentAction`.
- School upload: `uploadSchoolCourseDocument` from the `Kursanci > Dokumenty` tab.

Both actions revalidate the affected course, documents and student pages after a
successful upload.
