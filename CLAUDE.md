# Drively Claude Code guidance

## Repository map

Drively is an Nx 23 + pnpm 10 monorepo for a Polish driving-school platform. It is a
finished portfolio project: nothing is deployed, and every school and person in the
data is invented.

| Path                         | Responsibility                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `apps/web`                   | Next.js 16 / React 19 web product and school panel                                                              |
| `apps/mobile`                | Expo SDK 54 / React Native mobile client                                                                        |
| `apps/backend`               | Django 5.2 / DRF REST API through Podman Compose                                                                |
| `PRODUCT.md`                 | product context, users and scope                                                                                |
| `DESIGN.md`                  | cross-platform UX/UI principles and audit process                                                               |
| `docs/features`              | user-visible feature behavior                                                                                   |
| `docs/development`           | architecture, API, permissions, testing and workflows                                                           |
| `docs/backlog/zadania.md`    | the task list, empty since the project was finished, and the only status legend                                 |
| `docs/backlog/propozycje.md` | findings of the parallel analysis session awaiting the owner; not a task list, the delivery loop never reads it |
| `docs/ograniczenia.md`       | known limitations: what a production version would still need                                                   |

Read the target row in `docs/backlog/zadania.md`, the file its `Spec` column
names, and the nearest nested `CLAUDE.md` before changing an app; open
`PRODUCT.md` or `DESIGN.md` when the row turns on product intent or visual
language. Do not load all documentation.

A row carries its own gates: `Bez człowieka` says whether an agent may start
without one, `Zależy od` lists full IDs, `Bramki` names the environment it needs.
**Order in the file is the priority.** Closing a task means **deleting its row**
and its ID from every other row's `Zależy od`; the proof is the PR number in
`git log`, and a dependency is satisfied exactly when its ID is gone, so a stale
ID left behind fails the validator.

## Sources of truth

1. `PRODUCT.md` defines product outcomes, scope and explicit non-goals.
2. `DESIGN.md` defines the intended experience and cross-platform UI quality.
3. `docs/backlog/zadania.md` is the only source for implementation order.
4. Backend domain rules, permission enforcement and feature documentation define business behavior.
5. The REST API and validated schemas define the transport contract.
6. The web panel is a reference for established behavior, not a route list to copy:
   mobile adapts the capability, and launch parity is the same outcome for
   high-frequency work, not identical UI.
7. Tests confirm behavior but do not override documented product intent when a regression has been encoded.

Files in `docs/backlog` may expand acceptance criteria, never the order in
`zadania.md`. If sources conflict, stop, surface the conflict, and update the
approved source of truth before coding.

## Commands from repository root

Use the Nx targets (`serve`, `check`, `test` per app, `build` for web, and
`pnpm nx affected -t <target>`); each `project.json` lists what exists.
`apps/backend` is not a pnpm package; its targets run Podman Compose.
`node scripts/claude/required-checks.mjs --base origin/main --run` runs the gates
the committed diff maps to and prints `MANUAL` for the rest (backend lanes,
browser QA), which are still yours to run.

## Working method

- Start with `drively-repo-orientation` for unfamiliar or cross-app work.
- Work only on the first unblocked canonical backlog ID assigned for the session,
  never the next task of a detailed or historical roadmap.
- Use `drively-planner` for cross-app, permission-sensitive, migration or payment tasks.
- Keep changes coherent and reviewable; no opportunistic refactors inside a feature PR.
- Update the feature and development docs in the same change as the behavior.
- Never assume an external library API is current: use the pinned versions and
  official documentation (Context7 once the owner has signed in through `/mcp`,
  the vendor's documentation site until then).
- Path-scoped constraints live in `.claude/rules/*.md` and load with matching
  files; do not restate them here or in skills.

## End a session by writing down what it taught

A lesson that cost a correction, a red gate or a wasted turn goes, before the
session closes, to the one place read at the right moment:

| What the lesson is about                            | Where it goes                     |
| --------------------------------------------------- | --------------------------------- |
| How to carry out a step correctly                   | the skill that governs that step  |
| A trap tied to a path or a stack                    | the matching `.claude/rules/*.md` |
| Something crossing apps or the whole workflow       | this file                         |
| This machine, this owner, this repository's history | the session memory directory      |

One place each: a lesson written twice goes stale in one copy. Promoting a lesson
from memory into a skill or rule deletes the memory entry. A lesson that only
restates a file is not a lesson; correct the stale sentence instead.

## Code that is kept

- **Delete, do not comment out**; git history is the archive. That covers a prop
  kept "so call sites do not change" and a variant nobody selects: an ignored
  prop is a bug, removed with its call sites, not marked `@deprecated`.
- **Export nothing by habit**; a barrel re-exports what consumers import. Once a
  symbol is local, ESLint reports it if nothing uses it.
- **Run the unused-code gate before finishing**: each app names it (`knip` for
  `apps/web`), and it is outside `check` on purpose.

## One rule, one place

- **A rule the backend decides is read, never recomputed.** A lesson carries
  `canCancel` from the server because three clients disagreed on the boundary.
- **A rule the interface enforces is enforced by the service too.** A disabled
  button is a convenience; the endpoint is the guarantee.
- **A predicate that has to exist twice** (web and mobile cannot share a module)
  gets one named home per app and a `scripts/claude/validate-*-parity.mjs` that
  fails when the two drift.

## A comment says why, in one line

- A comment holds what the code cannot: a platform trap, a backend answer the
  call site would not expect, the origin of a constant. One line, two when the
  reason needs them.
- Write what holds now. Rejected alternatives, earlier versions and who decided
  live in `git log` and the PR.
- No dates, ticket identifiers or owner's notes in source, and no docstring that
  restates the signature.
- Some comments are read by machines: the reason above an `eslint-disable`, a
  `@knipignore`, and the files `scripts/claude/validate-*.mjs` parse. Condense
  around those, never through them.

## Language split (PL/EN), check before every commit

Full rules: `docs/development/language-convention.md`.

| Artifact                                                                       | Language    |
| ------------------------------------------------------------------------------ | ----------- |
| Identifiers, types, enum members and their stored values                       | **English** |
| Code comments and docstrings, in every app and every file type                 | **English** |
| Test names: `it`, `describe`, `test`, `def test_`, test IDs                    | **English** |
| Commit messages and PR titles (the title becomes the commit subject)           | **English** |
| Developer-facing text: logs, assertions, internal exceptions, error keys       | **English** |
| `docs/development/` and agent instruction files (`CLAUDE.md`, `.claude/**`)    | **English** |
| UI strings and any text a user can read, including backend-produced error text | **Polish**  |
| URL segments and query params (the whole visible address)                      | **Polish**  |
| PR descriptions, review replies                                                | **Polish**  |
| `docs/features/`, `docs/backlog/`, `PRODUCT.md`, `DESIGN.md`                   | **Polish**  |

Three traps: a Polish feature does not license a Polish comment (an English
comment quoting a Polish label is correct); test names follow the code, not the
product; `git log` is English and GitHub is Polish, so a change is described
twice on purpose. The convention is forward-only: everything you add or rewrite
conforms, and your own diff's comments and test names are where to check.

## Mandatory routing

- API/serializer/schema/status/permission change: `drively-api-contract`.
- Backend implementation change in `apps/backend`: `drively-backend`.
- Django model or migration change: `drively-migrations`.
- User-facing web change in `apps/web`: `drively-web`.
- Mobile feature or port in `apps/mobile`: `drively-mobile-parity`; motion,
  gestures and transitions: `drively-mobile-animation`.
- School-scoped data or role behavior: `drively-school-permissions`.
- Bug/regression/flaky behavior: `drively-debug-investigate` before editing;
  a red or flaky test batch: `drively-test-triage`.
- Selecting or starting a backlog task: `drively-task-intake`.
- Before completion: `drively-test-and-verify`; a user-visible web change also
  `drively-browser-qa`.
- Publishing a slice: `drively-ship-slice` (a dependent stack only on the owner's
  `/drively-stacked-pr`).
- Unattended loop: `drively-next-slice`; parallel sessions in their own
  worktrees: `drively-analysis-turn` (analysis), `drively-plan-ahead` (plans the
  loop's next rows).

A `drively-*` skill replaces a plugin skill for the same step, it does not run
beside it: `drively-debug-investigate` and `drively-test-triage` stand for
`systematic-debugging`, `drively-test-and-verify` for
`verification-before-completion`, `drively-reviewer` for `requesting-code-review`.
Of superpowers, `brainstorming` and `writing-plans` are the owner's interactive
planning process; `finishing-a-development-branch`, `subagent-driven-development`,
`executing-plans` and `using-git-worktrees` are not used here (they merge
locally, let subagents commit, or move the session off the loop's checkout).
Inside the two loop skills no superpowers skill runs, and the `pr-review-toolkit`
agents run only on the owner's request.

## Git and release safety

Claude may never merge a PR on its own initiative; push to `main` or `master`;
force-push, rebase, cherry-pick, amend or rewrite history; bypass branch
protection; deploy, submit or update Expo/EAS, publish packages or images, or
create releases; destroy databases, volumes, seed data or uncommitted work.
Claude may create commits, push only `claude/*`, and create/update PR metadata.
`git pull --ff-only` keeps a branch current; a pull that cannot fast-forward is a
divergence to surface, not to merge away. Updating a local `main` is fine;
pulling someone else's work into it to publish is not.

Merging needs an explicit human instruction in the current conversation, for the
PR it names, and goes only through `gh pr merge`, never a local merge into
`main`. `main` has no branch protection on GitHub; locally `.githooks/pre-push`
refuses any push outside `claude/*` or that is not a fast-forward, and
`pr-policy-guard.mjs` refuses a merge other than
`gh pr merge <N> --squash --subject …` of a `claude/*` PR. Whether a merge is
authorized is still this section's job.

Two standing exceptions, decided by the owner, each valid only inside its skill:

1. **Unattended delivery** (`drively-next-slice`). A PR may be self-merged when
   all five hold: the ID came from
   `validate-backlog.mjs --next --autonomiczne` with `--bramki <lista>` or
   `--bez-bramek` naming the environment the session has; the local gates for
   the touched apps are green and `validate-backlog.mjs` reports zero errors;
   the PR closes exactly its row, deleting the row and its ID from every
   `Zależy od`; a risky PR (`drively-ship-slice` step 3) had a
   `drively-reviewer` pass with no blocking finding left open; the merge is
   `gh pr merge <N> --squash --subject …`.
2. **Parallel analysis** (`drively-analysis-turn`). A PR may be self-merged when
   its head is `claude/analysis-*` and
   `node scripts/claude/validate-proposals-append.mjs --base origin/main` is
   green, which proves it only appends well-formed rows to
   `docs/backlog/propozycje.md`; that validator is the whole gate. Nothing else
   from that session merges, and a proposal reaches `zadania.md` only through
   the owner.

A PR failing a condition stays open for the human. The exceptions cover the
merge only; a decision a row needs is a stop, not a judgment call. There is no
GitHub CI: local gates are authoritative, and their results are what a merge
report states.

## Agent discipline

- Subagents are read-only (the guard holds the `drively-*` ones to reads); the
  main agent owns every edit and all Git operations. A parallel session works in
  its own worktree, never beside another in one checkout.
- Pass `model` explicitly: Sonnet for scouting, implementation and ordinary
  review, Fable/Opus for architecture, security and difficult decisions. Do not
  lower model quality to save context.
- A PR is one coherent change that leaves the product working: the feature plus
  its tests and documentation. Size is not a gate; split only on separate
  concerns (a migration before the feature that uses it), and say what a large
  PR contains so the human can decide.
- No `Co-Authored-By` or other AI attribution in commits or PRs.
