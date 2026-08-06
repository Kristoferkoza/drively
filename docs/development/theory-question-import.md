# Theory question catalog import

The official question catalog is imported through a Django management command instead of a one-off data migration. This keeps the process repeatable when the XLSX file changes.

## Command

```bash
python manage.py import_theory_questions katalog_dla_kandydatów_na_kierowców_2026.xlsx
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
python manage.py import_theory_questions katalog.xlsx --dry-run
python manage.py import_theory_questions katalog.xlsx --deactivate-missing
python manage.py import_theory_questions katalog.xlsx --license-category B
python manage.py import_theory_questions katalog.xlsx --include-verification-sheet
python manage.py import_theory_questions katalog.xlsx --media-base-url https://cdn.example.com/theory/questions
```

Use `--license-category` only for local checks or partial development imports. Production imports should import all categories so the question-to-license-category relation stays complete. Use `--deactivate-missing` with a full import, not with a partial category import.

`--include-verification-sheet` also reads the hidden `W trakcie weryfikacji` worksheet. Keep it disabled for production imports until those questions are approved.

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

| XLSX column | Backend field |
| --- | --- |
| `Numer pytania` | `Question.external_id` |
| `Pytanie` | `Question.text` |
| `Zakres struktury` | `Question.scope` (`PODSTAWOWY` -> `basic`, `SPECJALISTYCZNY` -> `specialist`) |
| `Liczba punktów` | `Question.points` |
| `Poprawna odp` | `Question.correct_answer` (`T` -> `YES`, `N` -> `NO`) |
| `Pytanie [EN]`, `[D]`, `[UA]` | `QuestionTranslation` rows (`en`, `de`, `uk`) |
| `Odpowiedź A/B/C [EN]`, `[D]`, `[UA]` | `QuestionOptionTranslation` rows |
| `Odpowiedź A/B/C` | `QuestionOption` rows for specialist questions |
| `Media` | media metadata and optional public URL |
| `Kategorie` | `LicenseCategory` rows and `QuestionLicenseCategory` links |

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
```

Useful options:

```bash
python manage.py sync_theory_question_media ./theory-question-media --prefix theory/questions
python manage.py sync_theory_question_media ./theory-question-media --force
```

The command scans the source directory recursively, matches files by filename against `Question.media_title`, uploads only files referenced by imported questions, and updates the database with URLs returned by Django's configured storage backend. It fails when duplicate filenames exist in the source directory, because the official catalog references media by filename only.

A complete production import usually looks like this:

```bash
python manage.py migrate
python manage.py import_theory_questions katalog.xlsx --dry-run
python manage.py import_theory_questions katalog.xlsx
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
