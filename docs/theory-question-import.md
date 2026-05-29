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
- imports only rows whose `Kategorie` column contains `B`,
- uses `Numer pytania` as the stable `Question.external_id`,
- updates existing questions and replaces their options,
- keeps questions missing from the new file active unless `--deactivate-missing` is passed.

Useful options:

```bash
python manage.py import_theory_questions katalog.xlsx --dry-run
python manage.py import_theory_questions katalog.xlsx --deactivate-missing
python manage.py import_theory_questions katalog.xlsx --license-category A
python manage.py import_theory_questions katalog.xlsx --all-license-categories
python manage.py import_theory_questions katalog.xlsx --include-verification-sheet
python manage.py import_theory_questions katalog.xlsx --media-base-url https://cdn.example.com/theory
```

`--include-verification-sheet` also reads the hidden `W trakcie weryfikacji` worksheet. Keep it disabled for production imports until those questions are approved.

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
| `Kategorie` | import filter for the driving license category |

Basic yes/no questions receive generated `Tak` and `Nie` options because the official spreadsheet leaves answer columns empty for those rows.

The current spreadsheet does not contain the app's learning module categories (`road-rules`, `driving-technique`, `vehicle-maintenance`, `accident-and-first-aid`). The importer assigns them with a keyword-based classifier so the existing category learning UI remains populated. Treat this as a pragmatic baseline; if the official source later exposes a dedicated topic/category column, replace the heuristic with source-driven mapping.

## Media handling

The importer stores media metadata from the `Media` column. It only sets `media_url` when `--media-base-url` or `THEORY_MEDIA_BASE_URL` is configured. This lets the database stay independent from the final storage provider.

For production, store question media in object storage behind a CDN, for example under:

```text
theory/questions/{filename}
```

Then run the importer with the public CDN/base path:

```bash
python manage.py import_theory_questions katalog.xlsx --media-base-url https://cdn.example.com/theory/questions
```

The catalog currently contains JPG/JPEG images and WMV videos. Browsers do not reliably play WMV files, so production video assets should be converted to MP4 or WebM while preserving stable filenames or a deterministic filename mapping.
