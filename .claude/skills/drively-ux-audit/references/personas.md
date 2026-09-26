# Personas

A persona key is the local part of a demo account. The e-mail is the key at
`DEMO_EMAIL_DOMAIN` (`apps/backend/apps/common/brand.py`), the shared password is
`DEMO_PASSWORD` (`apps/backend/apps/common/demo_seed/constants.py`). Never write
the password into a packet, a report or a finding: name the constant.

Which persona walks which area, in which mode and viewport, lives in
`scripts/claude/ux-audit-plan.mjs` (`AREAS`, `SWEEPS`, `HANDOFFS`). This file
says who each persona is, so a finding can say whose problem it is.

All of them exist only after `seed_demo_data --with-synthetic-school-data`. The
school is AUTOWERA unless stated.

## Learners, by stage

| Key | Stage | What they should meet |
|---|---|---|
| `new` | Fresh account, no course, one standalone service order | An empty course list that explains how to start; nothing that assumes a school |
| `reconsent` | Accepted an older privacy policy version | The consent gate before anything else |
| `candidate` | Asked to join the school's staff, request pending | A pending state that says what happens next |
| `enrolled` | Just enrolled, nothing done, instructor assigned, no lesson | Empty progress that points at the first step |
| `paperwork` | Instructor proposal pending, installments paid, upcoming and overdue, no lesson | The pilot learner: formalities, a decision to make, money owed |
| `theory-heavy` | Heavy theory use: sessions, mistakes, history | Theory at volume |
| `exam-ready` | Theory and practice complete | The way to the exam |
| `failed-exam` | Failed an exam, course extended, lessons continue | A setback explained without blame, a next step |
| `passed` | Course completed, certificate issued | A closed course, the certificate, the review prompt |
| `student` | Active course B plus an interrupted course A | See the overlap below |

## School staff

| Key | Permissions | What they should meet |
|---|---|---|
| `owner` | Full owner preset | Everything: finances, staff, settings |
| `school-office` | Office preset (`OFFICE_WORK_PERMISSIONS`): students, lessons, exams, documents and operations | Front desk work, no finances or staff management |
| `office-docs` | Students, documents and lesson documentation, read only | A narrow panel that does not look broken |
| `office-pricing` | Pricing only | One module, and a clear answer everywhere else |
| `instructor` | Instructor preset | Their day, their lessons and learners, from a phone |
| `instructor-new` | Instructor preset, no lessons | Empty instructor states |
| `instructor-two-schools` | Instructor at AUTOWERA and OSK Bulwar | The school switcher and which school a screen belongs to |
| `owner-new` | Owner of the empty school OSK Czysta Karta | Every list genuinely empty, each saying why |

## Platform

| Key | Role | What they should meet |
|---|---|---|
| `payments-staff` | Platform finance group | `/platnosci/operacje` and `/platnosci/reklamacje` |
| `anonymous` | Not signed in | Public pages and sign-in, registration, password reset |

## Overlaps and traps

- `student` is also a full manager of AUTOWERA. It sees the Praca tab and the
  "Twoja praca" section on purpose. Pure learner views are judged with
  `paperwork` or `enrolled`; `student` gets one delta chunk about the dual role.
- `manager` has exactly the owner's permissions and is not walked.
- `admin` exists only with `--with-admin` and is Django admin, not the web app.
- The PROPOSED lesson a learner confirms is in the future for about two days
  after seeding. Older seeds show a stale proposal: reseed, do not report it.
- `instructor` gets "Akcje" (outcome, no-show) on an upcoming lesson only once
  it has started, so a walk before the persona's first lesson of the day cannot
  open `LessonOutcomeDialog`. Read the first lesson's time and walk after it.
- Seed names come from a small pool, so the same name in two rows is often two
  people.
- Synthetic records get new uuids after `--reset-demo-school-data`. Reproduction
  steps name the click path and the learner's name, never only a uuid.
- Only demo personas can sign in. A handoff needs a record that belongs to one
  of them; when none exists, the handoff is unreachable with seed data, which is
  a coverage note, not a finding.
