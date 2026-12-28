# Drively

A platform for Polish driving schools: a panel for the office, a phone-sized workday
for the instructor and an account for the learner. A lesson is recorded once and shows
up where each of them needs it.

It is a finished portfolio project. Nothing is deployed, and every school and person
in the data is invented. The interface is in Polish, the code in English.

![The landing page, scrolled from top to bottom: one lesson seen by the instructor, the learner and the office](docs/assets/landing.gif)

## A look inside

| Lesson calendar                                                  | Learners                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Week view of lessons per instructor](docs/assets/calendar.png) | ![List of learners with payments and progress](docs/assets/learners.png) |

| Learner's record                                                                        | On a phone: the learner's day and the instructor's                                       |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![A learner's record with what still blocks the course](docs/assets/learner-record.png) | ![The learner's next step and the instructor's lessons to close](docs/assets/phones.png) |

## What it does

- **Learner:** one list of what to do next, booking lessons, theory practice and mock
  exams, documents and payments the school recorded.
- **Instructor:** the day on a phone, closing a lesson, the official lesson card and
  signatures.
- **Office:** an inbox of matters that need a decision, the calendar with conflict
  checks, enrolment, exams, registers and printable documents.
- **Owner:** staff permissions, branches, finances and analytics with export.

A school search with online checkout and an editorial section for drivers are written
and tested, but switched off by default ([why](PRODUCT.md#13-moduły-wyłączone-domyślnie)).

## Where to look in the code

| Topic                                                                                        | Start here                                                                                                                                          |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| One school never sees another's data, enforced by PostgreSQL row level security on 13 tables | [`tests/schools/test_row_level_security.py`](apps/backend/tests/schools/test_row_level_security.py), [permissions](docs/development/permissions.md) |
| Finding a free slot: instructor, car, working hours, daily limits                            | [`services/bookable_slots.py`](apps/backend/apps/schools/services/bookable_slots.py)                                                                |
| A calendar with drag and drop that also works from the keyboard                              | [`components/schedule-calendar`](apps/web/src/components/schedule-calendar)                                                                         |
| Rules that web and mobile must agree on, checked by scripts                                  | [`scripts/claude/validate-*-parity.mjs`](scripts/claude)                                                                                            |
| Scroll scenes computed from geometry, with a test that the car never touches the kerb        | [`(landing)/lib`](<apps/web/src/app/(landing)/lib>)                                                                                                 |

## Stack

- `apps/web`: Next.js 16, React 19, TypeScript, Tailwind CSS 4, React Hook Form, Zod
- `apps/mobile`: Expo SDK 54, React Native, Expo Router, NativeWind
- `apps/backend`: Django 5.2, Django REST Framework, PostgreSQL, Redis for rate limits
- Nx and pnpm for the workspace; Playwright, node:test, Jest and pytest for tests

## Run it locally

You need Node.js 24 (`.node-version`), pnpm 10 and Podman or Docker with Compose.

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env
cp apps/web/.env.example apps/web/.env.local

pnpm nx serve backend    # API on http://localhost:8000, keep it running

# in a second terminal, from apps/backend
podman compose exec backend python manage.py migrate
podman compose exec backend python manage.py import_sample_theory_questions
podman compose exec backend python manage.py seed_demo_data --with-synthetic-school-data --with-synthetic-reviews

pnpm nx serve web        # from the root: http://localhost:3001
```

Sign in as `enrolled@drively.com` (learner), `instructor@drively.com` or
`owner@drively.com`. The landing page shows the same accounts, and their shared password
is in [`demo_seed/constants.py`](apps/backend/apps/common/demo_seed/constants.py).

## How it was built

I built Drively alone between December 2025 and December 2026, and learned to work with
Claude Code on it. At first I gave the agent too much: it worked at night without
supervision, and I switched that off after three weeks because it made more mess than
progress. What replaced it is in this repository:

- a queue with one task at a time, now empty ([`docs/backlog`](docs/backlog/zadania.md)),
- rules the tools enforce instead of rules somebody has to remember
  ([`.claude/hooks`](.claude/hooks)),
- a review for risky changes: permissions, migrations and payments,
- decisions written down with the reason, including the ones not to build something
  ([`docs/decisions`](docs/decisions)).

## Documentation

[Product](PRODUCT.md), [design rules](DESIGN.md), [features](docs/features/),
[development](docs/development/), [decisions](docs/decisions/) and
[known limitations](docs/ograniczenia.md). The index is [`docs/README.md`](docs/README.md).

## Common commands

```bash
pnpm nx serve web        # frontend dev server (port 3001, fixed)
pnpm nx check web        # typecheck + lint + prettier
pnpm nx test web
pnpm nx coverage web     # the same suite with a coverage report, no threshold
pnpm nx build web
pnpm nx knip web         # unused files, exports, types and dependencies

pnpm nx serve backend    # podman compose up (API on port 8000) + the LAN bridge
pnpm nx check backend    # ruff + black + mypy + migration drift + fast tests (SQLite, no db service); this is the backend gate
pnpm nx test:fast backend  # the SQLite lane on its own
pnpm nx test backend     # full pytest suite (PostgreSQL); drively-test-and-verify has the targeted lane
pnpm nx run backend:migrations:check  # migration drift on its own; `check` already runs it
pnpm nx typecheck backend  # mypy with the Django and DRF plugins on its own; `check` already runs it

pnpm --dir apps/mobile start   # expo start; use this one to get the QR code
pnpm nx serve mobile     # same server, but no QR code (see Local environment)
pnpm nx check mobile     # typecheck + ESLint + prettier
pnpm nx test mobile      # Jest
pnpm nx coverage mobile  # Jest with a coverage summary, no threshold
pnpm nx lint mobile      # ESLint on its own; `check` already runs it
pnpm nx knip mobile      # same as web; see apps/mobile/CLAUDE.md for the three silenced entries

pnpm nx affected -t check   # only projects affected by your changes
```

Port conflicts, the phone QR code and reaching the backend from a phone:
[local environment](docs/development/local-environment.md).

There is no GitHub CI. The gates run locally: `pnpm nx check` and `pnpm nx test` for
the affected apps, plus the `scripts/claude/*` validators.

## License

[MIT](LICENSE). Two parts come from elsewhere and keep their own licenses: the
[`design-motion-principles`](apps/web/.claude/skills/design-motion-principles/UPSTREAM.md)
skill (MIT) and the Archivo and Manrope fonts (SIL Open Font License).
