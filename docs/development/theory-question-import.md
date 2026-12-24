# Theory question catalog import

There are two sources, and one is enough to run the product:

- **The sample set**, 64 questions written for this repository
  (`apps/theory/sample_questions.py`), text only, category B, enough for two full
  mock exams. Load it with `python manage.py import_sample_theory_questions`.
- **The official catalog**, an XLSX the Ministry of Infrastructure publishes. It is
  not in the repository; the rest of this document is about importing your copy.

The official question catalog is imported through a Django management command instead of a one-off data migration. This keeps the process repeatable when the XLSX file changes.

## Command

```bash
python manage.py import_theory_questions katalog_dla_kandydatów_na_kierowców_2026.xlsx --release-version 2026-07
```

Default behavior:

- reads the `katalog` worksheet only,
- imports Polish question text and Polish answer labels, plus the optional
  `[EN]`, `[D]` and `[UA]` translation columns when the sheet carries them, and
  reports per-language coverage after every run,
- ignores PJM sign-language media columns,
- imports rows for all driving license categories found in the `Kategorie` column,
- stores driving license categories in `LicenseCategory` and links them to questions through `QuestionLicenseCategory`,
- uses `Numer pytania` as the stable `Question.external_id`,
- updates existing questions and replaces their options,
- keeps questions missing from the new file active unless `--deactivate-missing` is passed.

Useful options:

```bash
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --dry-run
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --deactivate-missing
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --license-category B
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --include-verification-sheet
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --media-base-url https://cdn.example.com/theory/questions
```

Use `--license-category` only for local checks or partial development imports. Production imports should import all categories so the question-to-license-category relation stays complete. Use `--deactivate-missing` with a full import, not with a partial category import.

`--include-verification-sheet` also reads the hidden `W trakcie weryfikacji` worksheet. Keep it disabled for production imports until those questions are approved.

## Phone-sized media variants

The offline catalog does not ship the ministry's originals. For category B alone
they are 912 images at 414 MB and 1031 clips at 2.9 GB, which is not something
anyone downloads to a phone.

`build_theory_mobile_media` writes a smaller copy next to each original and
records its address and size on the question:

```bash
python manage.py build_theory_mobile_media --dry-run
python manage.py build_theory_mobile_media
```

Measured on the real catalog, this takes category B from 3.3 GB to roughly
550 MB: images become WebP at most 1080 px on the long edge (average 116 kB,
17% smaller than JPEG at the same quality), clips become 480p H.264 (average
430 kB). The catalog clips carry no audio stream, so the variant drops audio
entirely.

Quality is deliberately not pushed lower. These are road scenes where a sign has
to stay legible, and a variant nobody can read is worse than one nobody
downloads.

**A variant's name carries a hash of its content**
(`sign-mobile-<8 hex>.webp`). A phone decides what to download by name: it holds
a file, the manifest declares one, and matching names mean "already have it".
With a name derived only from the ministry's file name, a variant rebuilt at a
different quality would keep that name and never reach a device holding the old
one. Eight hex characters is a cache key over two thousand files, not a
signature.

Because the name cannot be predicted before the file exists, a rerun decides what
to skip from `Question.mobile_media_url` rather than from a guessed name: a
question whose recorded variant is still on disk is skipped. `--force` rebuilds
it and deletes the superseded file, so the media directory does not grow with
every rebuild. Variants built before this naming existed keep their old names and
are not rebuilt without `--force`, which is deliberate: nobody needs 550 MB of
churn to rename files whose content did not change.

Reruns skip variants that already exist; `--force` rebuilds them and `--limit`
stops after a given number, which is useful when working through 2600 files.
Both Pillow and ffmpeg are already in the backend image, so this adds no
dependency.

**The offline manifest points at these variants, never at the originals.** A
question whose variant has not been built yet reports an empty address and zero
bytes, which is how the download screen knows it cannot offer it.

## Catalog releases and versioning

The catalog is not ours. The Ministry of Infrastructure republishes it when
traffic regulations change, and separately withdraws individual questions with
immediate effect through its question verification commission. Practice is one
or two large revisions a year plus unscheduled withdrawals; there is no published
timetable.

**The filename carries the version.** `KATALOG_dla_kandydatów_na_kierowców_072026.xlsx`
is the July 2026 catalog, recorded as release `2026-07`. We reuse the ministry's
numbering rather than invent our own, so anyone looking at a release can tell
which file produced it.

`--release-version` is therefore required. An import without it is refused,
because a release nobody can name is a release nobody can point a device at.
Importing a new version marks every previously published release as superseded,
in the same transaction that writes the questions, so a failed import cannot
leave a published version promising content that was never written.

Every question also carries a `content_hash` over the fields a learner can see:
text, options and their order, correct answer, explanation, points, scope,
category and media URL. `updated_at` cannot serve this purpose, because it moves
on a re-import that changed nothing, which would make an unchanged catalog look
like a full replacement to every device that holds it.

**Detection of a new ministry file is manual, by design.** Nothing watches gov.pl.
Two revisions a year do not justify a watcher. The file lives on
<https://www.gov.pl/web/infrastruktura/prawo-jazdy> under "Baza pytań na prawo jazdy".

Close every import with:

```bash
python manage.py refresh_theory_catalog_release
```

**An environment whose questions predate versioning has no release at all**, so
its manifest answers 404 and the refresh refuses to run. That is every database
seeded before this feature existed. Name the ministry catalog those rows came
from and adopt them, once:

```bash
python manage.py refresh_theory_catalog_release --adopt-version 2026-07
```

The version is not guessed and no migration sets it, because nothing in the
database records which catalog the rows came from. Putting a made-up version
there would place a false answer exactly where the release exists to hold a true
one. The command refuses if a release is already published.

Check which release is current after an import:

```bash
python manage.py shell -c "from apps.theory.models import QuestionCatalogRelease; print(QuestionCatalogRelease.objects.current())"
```

## What clients read

Two read-only endpoints, both behind `user_has_theory_access`, both scoped to a
single licence category through `?licenseCategory=B` (default `B`).

### `GET /api/v1/theory/catalog/manifest/`

The complete declaration of the catalog for that category: release version and
publication date, per-layer question counts and byte sizes, the full list of
active questions with their content hashes, the exam blueprint and time limits,
and the caller's access expiry.

**The manifest is a completeness declaration, not a change list.** A client
compares it against what it holds; anything present locally and absent from the
manifest has been withdrawn and must be deleted. This is why there is no
tombstone endpoint and why the question list is never paginated. One mechanism
covers both a planned release and a sudden withdrawal.

`ETag` is computed over the payload minus `accessExpiresAt`, which differs per
user and must not force every device to re-download an unchanged catalog. A
request carrying a matching `If-None-Match` gets `304` and no body, so the
routine "am I current?" check costs nothing.

Responds `404` with code `theory_catalog_not_published` when no release has been
published, and `403` with code `theory_access_required` without theory access. Both
are raised from `apps/theory/exceptions.py`, so the body is the handler's
`{detail, codes}` like every other refusal.

### `GET /api/v1/theory/catalog/bundle/`

Every active question for the category with full text, options, correct answer
and explanation.

**The correct answer travels with the question deliberately.** Offline feedback is
impossible otherwise. Online, the exam endpoints withhold it until a session
finishes; that property does not hold for downloaded content, and the spec records
it as a decision rather than an oversight. It concerns the practice exam, never a
state one.

The size of this response is measured at publish time by `measure_text_bundle_bytes`
and stored per licence category on the release, so a download screen can promise a
number that was actually observed rather than estimated from column lengths.

`sync_theory_question_media` records each file's size in `Question.media_bytes`
during the pass it already makes over the files, which is what lets the manifest
report image and video layer sizes.

## What clients send back

### `POST /api/v1/theory/exam-sessions/offline/`

One exam solved with no network, uploaded when the network returns. Behind
`user_has_theory_access` like the two reads above, which is also why it does not
check the daily free-exam limit: the catalog cannot be downloaded without paid
access, so an offline attempt only ever exists for an account that has no limit.

**The device sends answers, never points.** The server rebuilds the question
snapshots from its own rows and grades the answers against them, so exam history
holds a result the server computed. A score present in the request body is
ignored, and a test says so.

**`clientSessionId` is the idempotency key**, unique per user by database
constraint. A repeated upload answers `200` with the attempt already recorded;
only a new attempt answers `201`. That is what makes it safe for a phone to keep
an item whose response never arrived, which is the failure the queue exists for.

A question withdrawn between the download and the upload cannot be recorded:
there is no row for the snapshot to point at, and accepting question text from the
device would let a client write its own history. Such answers are dropped, counted
in `skippedQuestions`, and the attempt keeps the ministry's ratio by scaling
`pass_score` (68 of 74) to the questions that remain. An upload in which every
question is unknown is refused with `422` and code
`offline_exam_unknown_questions`.

### `clientAnswerId` on the practice answer endpoints

The three practice answer endpoints accept two optional fields, used only when
replaying an answer given with no network: `clientAnswerId` (unique per user, so a
repeated replay records one answer rather than two, which would skew the accuracy
the summary reports) and `answeredAt` (clamped to now, so a replay arriving hours
late keeps its place in time instead of burying a better answer given since).

## Importer module structure

The importer code is split under `apps/theory/importers/` so each step can be tested without running the full management command:

- `spreadsheet.py` reads XLSX XML, maps workbook sheets, validates required headers and yields source rows,
- `parsing.py` normalizes raw row values, validates driving-license categories, maps answers/options and media metadata, and builds translation payloads from the language columns,
- `categorization.py` assigns Drively learning categories with keyword heuristics,
- `persistence.py` writes questions, options, translations and license-category relations in one transaction,
- `dtos.py` defines source rows, parsed question DTOs, parse issues and import result DTOs,
- `constants.py` keeps spreadsheet headers, sheet names, media extensions and categorization keywords.

Use `from apps.theory.importers import ...` from callers such as management commands and tests. Import concrete submodules only when testing a single importer responsibility.

## Local demo data

The project no longer ships a separate fake theory-question seed. Local demo data created by `python manage.py seed_demo_data` expects the official XLSX catalog to be imported first and then builds demo exam attempts from real active questions for the default `B` license category. Keep test-only fake questions under `tests/` so production and development seeds cannot accidentally mix synthetic questions with the official catalog.

## Spreadsheet mapping

| XLSX column                           | Backend field                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `Numer pytania`                       | `Question.external_id`                                                        |
| `Pytanie`                             | `Question.text`                                                               |
| `Zakres struktury`                    | `Question.scope` (`PODSTAWOWY` -> `basic`, `SPECJALISTYCZNY` -> `specialist`) |
| `Liczba punktów`                      | `Question.points`                                                             |
| `Poprawna odp`                        | `Question.correct_answer` (`T` -> `YES`, `N` -> `NO`)                         |
| `Pytanie [EN]`, `[D]`, `[UA]`         | `QuestionTranslation` rows (`en`, `de`, `uk`)                                 |
| `Odpowiedź A/B/C [EN]`, `[D]`, `[UA]` | `QuestionOptionTranslation` rows                                              |
| `Odpowiedź A/B/C`                     | `QuestionOption` rows for specialist questions                                |
| `Media`                               | media metadata and optional public URL                                        |
| `Kategorie`                           | `LicenseCategory` rows and `QuestionLicenseCategory` links                    |

Basic yes/no questions receive generated `Tak` and `Nie` options because the official spreadsheet leaves answer columns empty for those rows.

The current spreadsheet does not contain the app's nine learning module categories (`road-signs-and-signals`, `right-of-way`, `speed-and-distance`, `traffic-manoeuvres`, `driver-obligations`, `road-rules`, `driving-technique`, `vehicle-maintenance`, `accident-and-first-aid`). The importer assigns them with a keyword-based classifier so the existing category learning UI remains populated. Treat this as a pragmatic baseline; if the official source later exposes a dedicated topic/category column, replace the heuristic with source-driven mapping.

## Data model

Driving license categories are normalized instead of copied into a comma-separated text field:

- `LicenseCategory` stores stable codes such as `AM`, `A1`, `B`, `C`, `D`, `T`, `PT`.
- `QuestionLicenseCategory` links one question to every license category from the spreadsheet `Kategorie` column.
- `ExamSession.license_category` stores the license category used to generate a given exam attempt.
- `QuestionTranslation` and `QuestionOptionTranslation` store the `[EN]`, `[D]` and `[UA]` variants; `ExamSession.language` selects which one the serializer emits (`localized_question_text`).

This lets the backend filter summary counts, quick review, mistakes, category learning and mock exams by license category without duplicating question rows. The summary endpoint keeps the same response shape as before and uses the requested license category only as an input filter, not as an extra response field.

## Media handling

Do not commit official question media to the repository. The recommended production flow is:

1. import spreadsheet rows into the database,
2. upload referenced media files to object storage,
3. store only the final public media URL in `Question.media_url`.

The importer stores media metadata from the `Media` column. It only sets `media_url` when `--media-base-url` or `THEORY_MEDIA_BASE_URL` is configured. For the object-storage flow, prefer importing without a media base URL first, then use `sync_theory_question_media` to upload physical files and update URLs from the configured Django storage backend.

Use one flat object-storage prefix that matches the exact filenames from the spreadsheet `Media` column:

```text
theory/questions/{filename}
```

Keep a separate private/archive prefix for source files if you want to retain originals before conversion:

```text
theory/questions-original/{filename}
```

### Object storage configuration

Local development keeps Django's default filesystem storage. Production can switch media storage to any S3-compatible provider, for example AWS S3, Cloudflare R2, DigitalOcean Spaces or self-hosted MinIO:

```env
THEORY_MEDIA_STORAGE_BACKEND=s3
THEORY_MEDIA_STORAGE_PREFIX=theory/questions
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_STORAGE_BUCKET_NAME=drively-media
AWS_S3_REGION_NAME=auto
AWS_S3_ENDPOINT_URL=https://<account-id>.r2.cloudflarestorage.com
AWS_S3_CUSTOM_DOMAIN=cdn.example.com
AWS_QUERYSTRING_AUTH=false
```

`AWS_S3_CUSTOM_DOMAIN` should point at the public CDN/custom domain used by the frontend. Keep bucket credentials private and grant them only object read/write access for the media bucket.

### Media sync command

After importing the XLSX, upload files from a local folder and update `Question.media_url` values:

```bash
python manage.py sync_theory_question_media ./theory-question-media --dry-run
python manage.py sync_theory_question_media ./theory-question-media
python manage.py convert_theory_question_videos
python manage.py build_theory_mobile_media
python manage.py refresh_theory_catalog_release
```

`refresh_theory_catalog_release` has to run **last**, and skipping it is not a
cosmetic omission. Both preceding commands rewrite `media_url`: the sync fills it
in, the conversion repoints it from .wmv to .mp4. A `content_hash` left at its
import-time value therefore describes content nobody will be served, and a device
that downloaded in between would read an unchanged hash and keep a video address
that no longer resolves. The same command measures the text bundle size, which is
why the import deliberately leaves it unset.

Useful options:

```bash
python manage.py sync_theory_question_media ./theory-question-media --prefix theory/questions
python manage.py sync_theory_question_media ./theory-question-media --force
```

The command scans the source directory recursively, matches files by filename against `Question.media_title`, uploads only files referenced by imported questions, and updates the database with URLs returned by Django's configured storage backend. It fails when duplicate filenames exist in the source directory, because the official catalog references media by filename only.

A complete production import usually looks like this:

```bash
python manage.py migrate
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07 --dry-run
python manage.py import_theory_questions katalog.xlsx --release-version 2026-07
python manage.py sync_theory_question_media ./theory-question-media --dry-run
python manage.py sync_theory_question_media ./theory-question-media
```

The catalog currently contains JPG/JPEG images and WMV videos. Browsers do not reliably play WMV files, so production video assets should be converted to MP4 or WebM. Converted filenames differ from the source `Media` value, and no manifest is needed for that: the conversion planner looks from both sides, so a missing source next to an existing `.mp4` means the work is already done and only the rows need repointing (`media_conversion/files.py`). Reimporting the catalog and rerunning the conversion is therefore a safe cycle.

## Learning category split

The official spreadsheet contains driving-license categories but does not provide the same learning categories used in the Drively UI. The importer therefore assigns each question to an app learning category with keyword heuristics.

The current category set intentionally splits the broad road-rules bucket into smaller groups:

- `road-signs-and-signals`,
- `right-of-way`,
- `speed-and-distance`,
- `traffic-manoeuvres`,
- `driver-obligations`,
- `road-rules`,
- `driving-technique`,
- `vehicle-maintenance`,
- `accident-and-first-aid`.

After changing category heuristics, rerun `import_theory_questions` on the official XLSX so existing rows are reclassified. The importer updates existing questions by stable `external_id`, so this operation is safe and repeatable.

### Local video conversion to MP4

The official catalog contains WMV files, which are not reliably playable in browsers. For local development, convert imported question videos to MP4 after copying the media files into `MEDIA_ROOT/THEORY_MEDIA_STORAGE_PREFIX`.

The backend image includes `ffmpeg` so the conversion can run inside the backend container:

```bash
python manage.py convert_theory_question_videos --dry-run
python manage.py convert_theory_question_videos
```

Default behavior:

- reads videos from `MEDIA_ROOT/THEORY_MEDIA_STORAGE_PREFIX`, for example `media/theory/questions`,
- converts common non-web video formats such as `.wmv`, `.avi`, `.mpg`, `.mpeg` and `.mov` to `.mp4`,
- writes MP4 files next to the original files,
- updates all matching `Question` rows so `media_title`, `media_url`, `media_mime_type` and `media_type` point to the MP4 asset,
- leaves original source files in place unless `--delete-source` is passed.

Useful options:

```bash
python manage.py convert_theory_question_videos ./media/theory/questions --dry-run
python manage.py convert_theory_question_videos --force
python manage.py convert_theory_question_videos --delete-source
python manage.py convert_theory_question_videos --source-extension .wmv
python manage.py convert_theory_question_videos --ffmpeg-binary /usr/bin/ffmpeg
python manage.py convert_theory_question_videos --crf 26 --preset slow
```

When `THEORY_MEDIA_BASE_URL` is set, converted videos keep the same URL convention as imported images, for example:

```text
http://localhost:8000/media/theory/questions/example.mp4
```

After conversion, do not rerun `import_theory_questions` unless you also rerun `convert_theory_question_videos`; the spreadsheet still references original WMV filenames, so a fresh import will restore the original media titles and URLs.

The command delegates conversion responsibilities to `apps/theory/media_conversion/`:

- `files.py` resolves local media paths, normalizes extensions and builds target media URLs,
- `ffmpeg.py` owns ffmpeg availability checks and the actual transcoding command,
- `service.py` finds referenced videos, updates matching `Question` rows and coordinates dry-run, force and delete-source behavior,
- `reporting.py` formats missing-file and summary output for the management command.

Keep the management command focused on CLI option parsing and terminal output when extending video conversion behavior.
