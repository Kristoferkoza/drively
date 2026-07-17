# Language convention (PL vs EN)

Source of truth for the decision: `docs/backlog/refactor-jezyk-i-url.md`,
sections "Decyzje (2026-07-16)" and "Decyzje (2026-07-17)". This document turns
those decisions into executable rules for new code across `apps/backend`,
`apps/web` and `apps/mobile`. It does not retroactively change existing code -
the sweep of existing code against this convention is tracked separately as
`L26-STD-02`.

## Summary

- **Code is fully English.** Identifiers, comments, test names and commit
  messages are EN, with no exceptions. This includes enum member names and the
  values they serialize or store.
- **Polish is the product's presentation language.** UI strings, user-entered
  data, human-readable labels for enum values, and user-facing error text are
  Polish - including when that text originates in the backend. Drively ships one
  language and has no i18n layer; this convention does not ask for one.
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
`CourseStatus.ACTIVE`, not `"aktywny"`). The serialized value is part of the
data contract, so it follows the code rule even when the concept is
Polish-specific.

The human-readable Polish label is presentation, and **the backend may serve
it**: a `TextChoices` label, or a `{value, label}` pair in an API payload, is
an accepted way to deliver it (decision 2026-07-17). Making the client own a
value-to-label dictionary would duplicate the same mapping in web and mobile
for a single-language product, so this convention does not require it. The
value is what code branches on; the label is copy.

### UI strings

All user-visible text in `apps/web` and `apps/mobile` is Polish, delivered as
Polish literals or label maps in each app. There is no i18n layer and this
convention does not ask for one - do not go looking for the framework. UI
string files or literals are not subject to the ASCII/English rule; they are
Polish product content.

### Route segments

User-facing route segments (e.g. `/szkoly`, `/kursanci`, `/lekcje`) remain
Polish. This is a presentation-layer exception for SEO and UX consistency with
public marketing routes, not a contradiction of the "code is English" rule.
Route file/folder structure otherwise follows each framework's conventions.
Shortening these routes (e.g. slug instead of uuid) is scoped to `L26-STD-03`
and is out of scope here.

### Error messages

Split by audience, not by layer:

- **Error text that can reach a user is Polish**, including when the backend
  produces it (DRF validation messages, `ValidationError` text, any `detail`
  rendered by a client). Decision 2026-07-17, superseding the "EN on the
  backend, translated on the client" rule of 2026-07-16: neither client has a
  translation layer - `apps/web/src/lib/api-errors.ts` and
  `apps/mobile/src/lib/api/client.ts` both render the API `detail` as-is - and
  building two dictionaries for a single-language product buys nothing.
- **Developer-facing error text is English**: log messages, assertions, and
  internal exceptions that never surface to a user.
- **Machine-readable error keys and codes are English** even when the message
  they carry is Polish - `default_error_messages` keys, `self.fail("key")`
  arguments, error codes in a response body. The key is a contract; the
  message is copy.

This is the section to revisit first if Drively ever ships a second language.

### Comments

Code comments are English, regardless of the app.

### Test names

Test names (function/method names, `describe`/`it` blocks, test IDs) are
English, matching the code they verify.

### Commit messages

Commit messages are English - subject and body. They share an audience with
code comments (whoever reads the history to work out why a change happened),
so they follow the same rule.

PR descriptions stay Polish, as `CLAUDE.md` requires: they are a report for the
product owner, not a code artifact. The boundary is `git log` in English,
GitHub in Polish.

This rule is forward-only. Git history is immutable and is not swept.

### File names and document language

File and directory names are ASCII everywhere - no Polish diacritics in any
path, in any app or docs directory.

- Files under `apps/*` (code) use conventional English/technical naming.
  Next.js route segment directories are the exception covered above: they are
  part of the URL, so they stay Polish (`szkoly/`, `kursanci/`).
- Under `docs/`, the per-directory rule from `docs/README.md` is about the
  **content** language, not the file name: `docs/features/` is written in
  Polish (product behavior), `docs/development/` in English (implementation).
  Both use ASCII kebab-case file names, so an English file name over a Polish
  document is correct, not a violation.

## Enforcement

This document defines the standard; it is not yet enforced by lint/CI. Linting
or CI enforcement, where practical, and the sweep of existing non-conforming
code are tracked in `L26-STD-02`.

A detector has to tokenize and skip string literals; a regex over diacritics or
Polish stems does not work here. `L26-STD-02` in
`docs/backlog/refactor-jezyk-i-url.md` records why, with numbers.
