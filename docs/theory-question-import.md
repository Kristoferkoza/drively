# Theory question catalog import

The official question catalog is imported through a Django management command instead of a one-off data migration. This keeps the process repeatable when the XLSX file changes.

## Command

```bash
python manage.py import_theory_questions katalog_dla_kandydatów_na_kierowców_2026.xlsx
```

Default behavior:

- reads the `katalog` worksheet only,
- imports Polish question text and Polish answer labels only,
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


## Local demo seed

`python manage.py seed_theory_questions` is still a lightweight local/demo seed. It now also refreshes the license-category dictionary and links every seeded demo question to the default `B` category. Keep that behavior aligned with the test fixture so default theory endpoints and exam-blueprint tests continue to exercise the same category-filtered path as production imports.

## Spreadsheet mapping

| XLSX column | Backend field |
| --- | --- |
| `Numer pytania` | `Question.external_id` |
| `Pytanie` | `Question.text` |
| `Zakres struktury` | `Question.scope` (`PODSTAWOWY` -> `basic`, `SPECJALISTYCZNY` -> `specialist`) |
| `Liczba punktów` | `Question.points` |
| `Poprawna odp` | `Question.correct_answer` (`T` -> `TAK`, `N` -> `NIE`) |
| `Odpowiedź A/B/C` | `QuestionOption` rows for specialist questions |
| `Media` | media metadata and optional public URL |
| `Kategorie` | `LicenseCategory` rows and `QuestionLicenseCategory` links |

Basic yes/no questions receive generated `Tak` and `Nie` options because the official spreadsheet leaves answer columns empty for those rows.

The current spreadsheet does not contain the app's learning module categories (`road-rules`, `driving-technique`, `vehicle-maintenance`, `accident-and-first-aid`). The importer assigns them with a keyword-based classifier so the existing category learning UI remains populated. Treat this as a pragmatic baseline; if the official source later exposes a dedicated topic/category column, replace the heuristic with source-driven mapping.

## Data model

Driving license categories are normalized instead of copied into a comma-separated text field:

- `LicenseCategory` stores stable codes such as `AM`, `A1`, `B`, `C`, `D`, `T`, `PT`.
- `QuestionLicenseCategory` links one question to every license category from the spreadsheet `Kategorie` column.
- `ExamSession.license_category` stores the license category used to generate a given exam attempt.

This lets the backend filter summary counts, quick review, mistakes, category learning and mock exams by license category without duplicating question rows. The summary endpoint keeps the same response shape as before and uses the requested license category only as an input filter, not as an extra response field.

## Media handling

The importer stores media metadata from the `Media` column. It only sets `media_url` when `--media-base-url` or `THEORY_MEDIA_BASE_URL` is configured. This lets the database stay independent from the final storage provider.

For the baseline importer, store public assets in one flat object-storage prefix that matches the exact filenames from the spreadsheet `Media` column:

```text
theory/questions/{filename}
```

Keep a separate private/archive prefix for source files if you want to retain originals before conversion:

```text
theory/questions-original/{filename}
```

Then run the importer with the public CDN/base path:

```bash
python manage.py import_theory_questions katalog.xlsx --media-base-url https://cdn.example.com/theory/questions
```

The catalog currently contains JPG/JPEG images and WMV videos. Browsers do not reliably play WMV files, so production video assets should be converted to MP4 or WebM. Once converted filenames differ from the source `Media` value, extend the importer with a media manifest that maps the original filename to the public web filename before running a production video import.
