# Language convention (PL vs EN)

Source of truth for the decision: `docs/backlog/school-system/standardy/01-konwencja-jezyka-kod.md`,
section "Decyzje (2026-07-16)". This document turns that decision into
executable rules for new code across `apps/backend`, `apps/web` and
`apps/mobile`. It does not retroactively change existing code - the sweep of
existing code against this convention is tracked separately as `L26-STD-02`.

## Summary

- **Code is fully English.** Identifiers, comments, test names and
  code/API-level error messages are EN, with no exceptions.
- **Polish lives only in the presentation layer** (UI strings via i18n) and in
  user-entered data. Error messages are translated on the client, not in the
  backend/API layer.
- **User-facing route segments stay Polish** (SEO/UX, consistent with public
  routes). This is a deliberate presentation-layer exception; shortening or
  reworking routes is a separate task (`L26-STD-03`), not covered here.

## Rules by area

### Code identifiers

Models, fields, functions, methods, classes, types, interfaces, constants,
dictionary/object keys, and enum member names are always English, following
each language's conventional casing (e.g. `snake_case` for Python, `camelCase`
for TypeScript variables/functions, `PascalCase` for types/classes).

Do not name identifiers after Polish domain words even when the concept is
Polish-specific (e.g. use `pkk_number`, not `numer_pkk`). Polish terminology
belongs in the UI label or comment that explains the field to a Polish user,
not in the identifier itself.

### Enum and domain values

Enum member names and their stored/serialized values are English (e.g.
`CourseStatus.ACTIVE`, not `"aktywny"`). The human-readable Polish label for a
domain value is a presentation concern - a UI string keyed off the English
enum value.

### UI strings

All user-visible text in `apps/web` and `apps/mobile` is Polish, delivered
through the existing i18n/label patterns already used in each app. UI string
files or literals are not subject to the ASCII/English rule; they are Polish
product content.

### Route segments

User-facing route segments (e.g. `/szkoly`, `/kursanci`, `/lekcje`) remain
Polish. This is a presentation-layer exception for SEO and UX consistency with
public marketing routes, not a contradiction of the "code is English" rule.
Route file/folder structure otherwise follows each framework's conventions.
Shortening these routes (e.g. slug instead of uuid) is scoped to `L26-STD-03`
and is out of scope here.

### Error messages

- **Backend/API error messages** (exception text, DRF validation error
  strings, error codes) are English. They are a developer/API contract, not
  end-user copy.
- **Client-facing error messages** are Polish and are produced by translating
  the API error code/shape on the client, not by localizing strings on the
  backend.

### Comments

Code comments are English, regardless of the app.

### Test names

Test names (function/method names, `describe`/`it` blocks, test IDs) are
English, matching the code they verify.

### File names

File names follow the existing per-directory convention already documented in
`docs/README.md`:

- Files under `apps/*` (code) use conventional English/technical naming.
- Files under `docs/features/` are Polish, ASCII-only, describing product
  behavior.
- Files under `docs/development/` (including this one) are English,
  ASCII-only, describing implementation.

## Enforcement

This document defines the standard; it is not yet enforced by lint/CI. Linting
or CI enforcement, where practical, and the sweep of existing non-conforming
code are tracked in `L26-STD-02`.
