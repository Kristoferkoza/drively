# Known false alarms

Each entry looked like a solid finding until somebody checked it. The largest
source of false alarms in a view audit is the audit itself, not the product, so
read this before reporting and cite an entry when a skeptic drops a candidate.

Add to it after every run: each finding the owner marked `fałszywe` or `gust`
becomes one line here, generalised to the pattern, with the run it came from.

## Environment

- **A control that renders but does nothing, or a theme toggle shown as an
  empty square.** The page was opened from `127.0.0.1`, where the app does not
  hydrate, or from `next dev` on the reference machine. Use `localhost` and the
  production build (`web-e2e.mjs --serve-only`).
- **A route answering 404 under `/szkoly-jazdy`, `/wyszukiwarka`,
  `/strefa-kierowcy`, `/redakcja` or the price list.** The pilot switches those
  modules off at build time; the 404 is the intended answer.
- **The request-limit page `/limit-zapytan`.** Too many requests from one
  address during the run. An environment state, not a product finding.

## Reading the page

- **"The form lost its value."** Accessibility snapshots and `innerText` do not
  show what is typed into form fields. Read the field's value before reporting.
- **"The date field is a native input."** The visible date control is
  `react-aria` segments; the `input[type=date]` next to it is its hidden helper.
- **"The wizard validates too early."** The symptom and its cause sat in
  different files: a button switched `type` from `button` to `submit` in the
  same DOM node (#718). Report what the persona sees, never a guessed cause.

## Seed data

- **"The same learner is booked twice at the same time."** Seed names come from
  a small pool; two rows with one name are two people. The backend rejects
  learner, instructor and vehicle collisions on save.
- **"The proposal is in the past" or "the learner cannot confirm the lesson."**
  The PROPOSED lesson is in the future for about two days after seeding. Reseed.
- **"A learner sees the Praca tab and a work section."** `student` is also a
  manager of AUTOWERA on purpose. Judge learner views with `paperwork` or
  `enrolled`.

## Product decisions that look like defects

- **"The calendar hides most entries by default."** The legend comes from the
  backend with `defaultHidden`, so a learner with a staff role starts from their
  own lessons. A filter choice, not a failure.
- **"Practice hours 12/16/30 h is a broken counter."** Three numbers on purpose
  (used, including bookings, limit), with an explanation button next to them.

## Owner verdicts

One line per verdict: `<key or pattern>: <why it is not a finding> (run <id>, <fałszywe | gust>)`.

- `page:/szkoly/[slug]|states|reviews-tile-disappears`: a module guarded by a single permission hides its hub tile when that permission is missing; only analytics stays, because it aggregates three modules (`apps/backend/apps/schools/modules.py`) (run 2026-09-18, `fałszywe`)
- `page:/profil/konto|usefulness|missing-password-changed-date`: the last password change is shown under the two-factor block in `AccountSecurityTile.tsx`; read the whole tile before reporting (run 2026-09-18, `fałszywe`)
