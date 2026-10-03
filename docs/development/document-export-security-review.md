# Document export: security review

Reviewed on 2026-09-21, before a school sees the feature. The export is the
first path in the product that hands the personal data of many learners to one
file that leaves the application, so this records what was checked, how, and
what was left out on purpose.

## The path under review

1. The operator clicks **Pobierz komplet (ZIP)**: on the course card
   (`/szkoly/<slug>/kursanci/<course>/komplet`) or on the export screen
   (`/szkoly/<slug>/kursanci/eksport/pobierz?od=&do=&tylkoGotowe=`).
2. The web route asks the backend for the selection with the operator's token:
   `students/<course>/completion-package/` for one course,
   `documents/bulk-export/download/` for many.
3. For every available document with a print page, the web server opens that
   page in headless Chromium with the operator's cookies and prints it to PDF.
4. The PDFs and a `spis.txt` manifest are zipped in memory and sent as the
   response. Nothing is written to disk on the way.

## What was checked

**School isolation.** The bulk selection is
`get_school_student_enrollments(membership)`, where the membership comes from
the requesting user and the school in the URL, never from an identifier in the
query. The web renders only the course identifiers the backend returned, under
the school in the URL, and each print page asks the backend again with the same
cookies, so a foreign identifier would be refused a second time.
`tests/schools/test_document_bulk_export_security.py` proves it with two
schools that both have closed courses, and with one person on both schools
asking each in turn: the answer never names a course of the other school.
`e2e/document-export-download.spec.ts` and
`e2e/course-package-download.spec.ts` prove the same through the web routes: a
stranger's request for this school's archive gets a refusal, never a zip.

**Roles.** An instructor downloads only the courses assigned to them, while the
owner of the same school gets both (`test_an_instructor_gets_a_narrower_archive_than_the_owner`).
A member without `students:view` gets 403 rather than an empty archive, and the
web route passes that status on as a sentence, not as a file. Each package still
goes through `build_completion_package` for the reader's membership, and
because the download returns unavailable documents too, a test checks that the
settlement does not reach an instructor's download even as a missing entry.

**Logs.** The backend request logger writes the URL pattern, never the path,
and gunicorn in the image runs without an access log. The test
`test_the_download_writes_no_learner_name_to_the_logs` captures the request,
event and `django.request` loggers during a download and finds neither the
learner's name nor the e-mail address, after asserting that something was
logged at all. On a generated export, after four downloads of the demo school,
the web server log and the backend container log contain none of the demo
learners' names. The development server's own access line shows the school slug
and the date filters, which are not personal data. The renderer logs nothing:
a page that fails to print becomes a skipped entry with a reason.

**Nothing stays on the server.** The archive is built with `zipSync` in memory
and returned as the response body; `page.pdf()` is called without a path, so the
PDFs never touch disk. Both responses carry `Cache-Control: no-store`, which the
e2e test asserts. The renderer prints in `browser.newContext()`, a
non-persistent context that keeps cookies and cache in memory, and closes the
browser in a `finally`. During the e2e run no Playwright profile directory was
left behind in the temporary folder. There is therefore no retention period to
align with `docs/legal/umowa-powierzenia.md`: the archive exists only for the
length of the request.

**Rate.** The download has its own budget, `document_bulk_download` at 12 an
hour per user, apart from the preview's 30, plus the global burst ceiling
(`docs/development/rate-limiting.md`).

**File names.** Folder and file names carry the closing date, eight characters
of the course identifier and the document key. Learner names appear only inside
`spis.txt`, which is the one place the office can read whose folder is whose.

## Fixed during the review

**The print origin came from the request.** With `INTERNAL_WEB_URL` unset, the
renderer printed from `request.nextUrl.origin`, which Next builds from the
`Host` header, so a request with a forged `Host` would have sent the server's
Chromium, carrying the caller's cookies, to a host of the caller's choosing.
`getInternalWebUrl()` now falls back to `http://localhost:$PORT` instead; the
image sets `INTERNAL_WEB_URL` explicitly.

## The documentation access log

Reading a course's training card, on the print page or inside an archive, writes
one `ENROLLMENT_CARD_VIEWED` event on the enrollment (`SchoolStudentDocumentationCardView`),
the actor being the session the archive's Chromium carries. Its address is the
downloader's: `renderCourseDocuments` hands the download request's own
`X-Forwarded-For` to the Chromium context, so the print pages reach the backend
with the header the operator's browser would have sent, under the same
`NUM_PROXIES` trust as every other panel call (`docs/development/rate-limiting.md`).
The user agent is the web server's own (`node`), as for every read the panel
makes through its server, so the log does not tell an archive read from a panel
one; the address and the actor are what it records.

## Not checked, on purpose

- **A profile left by a crash.** If the web process dies mid-render, Playwright
  cannot remove its temporary profile directory. The repository rules forbid
  reading browser profiles, so no leftover was opened; by Playwright's documented
  behaviour a non-persistent context stores neither the cookies nor the pages in
  it.
- **The Chromium sandbox.** Playwright launches Chromium without its sandbox by
  default, and the renderer keeps that default. It visits only the web's own
  print pages, whose user-entered text React escapes, so no untrusted page runs
  in it.
- **Load.** Concurrent downloads by several operators were not measured; the
  per-user budget and the ten-course ceiling bound one account, not the server.
- **The archive after it leaves.** What the school does with the file on its
  own disk is the controller's responsibility under the data processing
  agreement, not the product's.
