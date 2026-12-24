# Language convention (PL vs EN)

Decided on 2026-07-16 and 2026-07-17. This document is the standing source of
truth and turns those decisions into executable rules for new code across `apps/backend`,
`apps/web` and `apps/mobile`. It is forward-only: the one-off sweep of existing code against it is
done, and its decisions are recorded in `docs/decisions/2026-decyzje-projektowe.md`.

## Summary

- **Code is fully English.** Identifiers, comments, test names and commit
  messages are EN, with no exceptions. This includes enum member names and the
  values they serialize or store.
- **Polish is the product's presentation language.** UI strings, user-entered
  data, human-readable labels for enum values, and user-facing error text are
  Polish - including when that text originates in the backend. Drively ships one
  language and has no i18n layer; this convention does not ask for one.
- **The whole user-visible URL stays Polish** - route segments and query
  parameters alike (SEO/UX, consistent with public routes). This is a deliberate
  presentation-layer exception; which routes were shortened was decided
  separately and is recorded in `docs/decisions/2026-decyzje-projektowe.md`, not covered here.
- **The API contract is English.** The address bar speaks Polish, the code speaks
  English, and the mapping between them sits at the `server-only` boundary.

## Rules by area

### Code identifiers

Models, fields, functions, methods, classes, types, interfaces, constants,
dictionary/object keys, and enum member names are always English, following
each language's conventional casing (e.g. `snake_case` for Python, `camelCase`
for TypeScript variables/functions, `PascalCase` for types/classes).

The one exception is an object key that **is** a user-visible URL query-param
name - a `nuqs` parser key, a `createLoader`/`createPaginationLoader` key, a
`searchParams` key. There the key is not a name the code chose; it is the URL,
so it follows the URL rule below and stays Polish.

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

A person named inside a UI sentence takes the colon form, "instruktor: Anna
Nowak", never a name placed where Polish would decline it ("przez instruktora
Anna Nowak"). It goes through one helper per side: `formatPersonWithRole` in
`apps/web/src/lib/formatters/name.ts` and `format_person_with_role` in
`apps/backend/apps/schools/presenters/users.py` for text the backend words.

### URLs: route segments and query parameters

The user-visible URL is Polish end to end - both the path and the query string:

```text
/szkoly-jazdy?kategoria=B&miasto=Warszawa&cenaOd=3500
```

This is a presentation-layer exception for SEO and UX consistency with public
marketing routes, not a contradiction of the "code is English" rule. A query
param is the same artefact as a route segment: something the user reads in the
address bar, copies into a message and shares. Splitting the two would produce a
half-Polish URL, which is worse than either language on its own.

Route file/folder structure otherwise follows each framework's conventions.
Which routes keep a uuid rather than a slug was decided separately and is
recorded in `docs/decisions/2026-decyzje-projektowe.md`; it is out of scope here.

One Polish param name collides with the language: `do` (the `od`/`do` date pair)
is a JavaScript reserved word, so it survives as a property key but never as a
variable. Destructure it under an English name -
`const { do: dateTo } = params` - rather than dropping the param.

### The API contract

**The API contract is English, and it is not the URL the user sees.** Every
backend call in `apps/web` is issued from a server component (`import
'server-only'` in `src/server/api.ts` and each feature's `lib/api.ts`), so
`/api/v1/schools/search/?category=B` is a server-to-server request: it never
reaches the address bar and never appears in the browser's network tab. It is a
code artefact and follows the code rule.

So a Polish query param is translated to its English API name at the
`server-only` boundary, in the page that issues the call:

```ts
// apps/web/src/app/(dashboard)/szkoly/[slug]/kursanci/page.tsx
const { szukaj, kategoria, instruktor } = await loadSearchParams(searchParams);
const students = await getSchoolStudents(uuid, {
  search: szukaj, // URL is Polish, API is English
  category: kategoria,
  instructor: instruktor,
});
```

This is already how the app works - `strefa-kierowcy` maps its list filters in
`strefa-kierowcy/components/list-page/driver-zone-kind-page-params.ts`, and every panel list maps in
its `page.tsx`. Do not send a Polish key to the backend, and do not teach the
backend a Polish alias to accept one: `query_params.get("search") or
query_params.get("szukaj")` is one name too many, and the dead half is not a
compatibility layer - the app is not released.

The failure mode is silent, which is why this is a rule and not a preference: a
query param that no one reads returns `None`, the filter is skipped, and the
list quietly stops filtering instead of raising. Renaming a param on one side
only produces wrong results, not a red test.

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

A PR title is English too: the squash merge makes it the commit subject on
`main`. PR descriptions and review replies stay Polish, as `CLAUDE.md` requires:
they are a report for the product owner, not a code artifact. The boundary is
`git log` in English, GitHub in Polish.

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
- Agent instruction files (`CLAUDE.md` at every level, `.claude/rules/**`,
  `.claude/skills/**`, `.claude/agents/**`) are English; a Polish label they
  quote stays Polish inside quotation marks.

## Punctuation: no long dash

The long dash (`—`) does not appear in text a person reads: no code comments, no
docstrings, no documentation, no UI copy, no commit message or PR description. It
is a well known tell for machine-written prose. Use a comma, a colon, parentheses,
or a full stop and a new sentence.

Three exceptions, each because the character is a value rather than punctuation:

1. A lone dash as a table cell, `'—'` in JSX or `| — |` in markdown, meaning "no
   value". `validate-backlog.mjs` reads the markdown one as data.
2. The published document-template notice in `print_templates.py` and its web
   mirror. `PUBLISHED_FINGERPRINTS` hashes that label and its test says to append
   the next version rather than edit a published one.
3. The en dash in a range (`08:00–20:00`, `2–5`). Correct Polish typography.

`scripts/claude/validate-no-em-dash.mjs` enforces this and runs in the automation
gate. The sweep of 2026-08-09 removed 2594 occurrences; the guard exists because
most of them were written by the agent that is also expected to follow the rule.

## Enforcement

The long-dash rule above is enforced by `scripts/claude/validate-no-em-dash.mjs`.
The language split is enforced for one shape of mistake, in each app's own
test lane: copy that is English end to end, sitting in a position a person
reads it from (QA-23, after the web guard of 2026-09-04).

| App            | Gate                                                         | What it reads                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`     | `tests/ui-copy-language.test.ts` (`pnpm nx test web`)        | `aria-label`, `aria-description`, `alt`, `title`, `placeholder`                                                                                                                                                                                                                                                             |
| `apps/mobile`  | `src/uiCopyLanguage.test.ts` (`pnpm --dir apps/mobile test`) | `accessibilityLabel`, `accessibilityHint`, `alt`, `title`, `placeholder` as props under `app/` and `src/`, and `title:` as an object key (`options={{ title }}` of a router screen)                                                                                                                                         |
| `apps/backend` | `tests/test_copy_language.py` (`pnpm nx check backend`)      | keyword arguments and dictionary keys named `detail`, `message`, `title`, `subject`, `label`, `description`, `error`, `help_text`, `verbose_name`, `note`, `notes`; the message of `ValidationError`, `PermissionDenied`, `NotFound`, `ParseError`, `APIException` and the e-mail delivery errors; `default_error_messages` |

All three are a word list, not a language detector, and all three stay quiet
on a single borrowed word (PDF, SMS, WORD), because one word is not a
sentence. The two front ends read short names with the same list and the
same rule: a string with a space in it, an English function word or common
verb, and no Polish marker (a diacritic or a Polish function word) is
English; it catches "Go to the Next Month". The backend reads whole sentences,
so its list is longer by the verbs and adjectives of a typical error message
("Enter a valid phone number." has no function word) and a Polish function
word is a vote, not a veto: more English words than Polish ones, and no
diacritic, is English, which is what lets "You do not have permission" through
the `do`. On every list `to`, `a`, `on`, `by` and `no` are deliberately absent,
because each is also a Polish word. The backend reads with `ast`, so an
implicitly concatenated or f-string message is judged whole and an exception
imported under an alias is still read; the two front ends read attributes
with a regular expression, so a value that is a bare identifier or a ternary
is out of reach, and stays that way.

An English word inside a Polish sentence is the other shape, and a jargon guard
catches it in all three apps: `apps/web/tests/ui-copy-jargon.test.ts`, the
jargon cases of `apps/mobile/src/uiCopyLanguage.test.ts` and
`test_backend_copy_never_explains_the_system` in
`apps/backend/tests/test_copy_language.py`. The three read one file,
`apps/backend/tests/copy_jargon.json` (with the backend, because its container
sees only its own tree): the pattern, plus `flagged` sentences every guard must
catch and `allowed` ones none may. It names developer vocabulary in every
inflected form (`serwerem`, `tokenu`, `slotów`), and a session except one of
learning or an exam (`sesji nauki`, `sesja egzaminu`); a `slot` right after `-`
or `[` is a Tailwind `data-slot` selector and passes. The same guards catch a
spaced hyphen between two words ("Termin jest zajęty - wybierz inny."), which
wants a comma or a full stop; between numbers ("10:00 - 11:00") or next to an
interpolated value it is a range and passes. The front ends read every quoted
string and the JSX text of a `.tsx` file that looks Polish, the backend the
copy positions above. Web leaves out the terms and the privacy policy
(`regulamin`, `polityka-prywatnosci`): a user consents to a version of them, so
a reworded sentence is a new version, and they name a session on purpose.
`checkout` is not on the list while the payment texts switched off in the pilot
still say it; it joins when they are reworded.

Text outside those positions is not read, and the convention wants most of it
English anyway: log lines, assertions, `ImproperlyConfigured`, a management
command's argparse `help`, the rationale strings of a selector. Existing
non-conforming identifiers and comments are not swept by a task any more: the
one-off sweep is done, and what is left conforms when somebody rewrites it.
