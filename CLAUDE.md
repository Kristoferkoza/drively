# Drively Claude Code guidance

## Repository map

Drively is an Nx 23 + pnpm 10 monorepo for a Polish driving-school platform.

| Path | Responsibility |
|---|---|
| `apps/web` | Next.js 16 / React 19 web product and school panel |
| `apps/mobile` | Expo SDK 54 / React Native mobile client |
| `apps/backend` | Django 5.2 / DRF REST API through Podman Compose |
| `PRODUCT.md` | product direction, users, scope and launch gates |
| `DESIGN.md` | cross-platform UX/UI principles and audit process |
| `docs/features` | user-visible feature behavior |
| `docs/development` | architecture, API, permissions, testing and workflows |
| `docs/backlog/launch-2026.md` | the only active implementation queue, and the only status legend |
| `docs/backlog` | supporting specifications: one folder per module, one flat file per refactor |

Before selecting or planning product work, read `PRODUCT.md`, `DESIGN.md`, and
the target item in `docs/backlog/launch-2026.md`. Then read the nearest nested
`CLAUDE.md` before changing an app. Do not load all documentation; open only the
file named in the item's `Spec` column.

A queue row carries its own gates: `N3` says whether an agent may start without a
human, `Depends-on` lists full IDs, `Slice` gives the exact slice count, and
`Dowód` holds the merged PR number (e.g. `#238`), never a branch name, never a
raw SHA. The PR number is known the moment `gh pr create` returns, so a slice
records its evidence and flips its row to ✅ in that same PR (create the PR, write
`(#N)` into `Dowód`, push, merge), no separate SHA-carrying follow-up PR. `Dowód`
never carries a dependency: a cell naming a precondition is not evidence of
progress.

## Sources of truth

1. `PRODUCT.md` defines product outcomes, scope and explicit non-goals.
2. `DESIGN.md` defines the intended experience and cross-platform UI quality.
3. `docs/backlog/launch-2026.md` is the only source for implementation order.
4. Backend domain rules, permission enforcement and feature documentation define business behavior.
5. The existing web panel is a reference for established behavior, not a
   requirement to copy every route to mobile.
6. The REST API and validated schemas define the transport contract.
7. Mobile adapts the capability to native navigation and interaction; launch
   parity means the same user outcome for high-frequency work, not identical UI.
8. Tests confirm behavior but do not override documented product intent when a regression has been encoded.

Detailed files in `docs/backlog` may expand acceptance criteria. They never
override the priority or sequence in `launch-2026.md`. If sources conflict, stop,
surface the conflict, and update the approved source of truth before coding.

## Commands from repository root

Targets are the usual Nx ones (`serve`, `check`, `test`, `build`) per app, plus
`pnpm nx affected -t <target>`; `nx.json` and each `project.json` list what
exists. Use the Nx wrappers from the root unless a documented app-local command
is required. `apps/backend` is not a pnpm package; its Nx targets execute Podman
Compose.

## Working method

- Start with `drively-repo-orientation` for unfamiliar or cross-app work.
- Work only on the first unblocked canonical backlog ID assigned for the session;
  do not pick the next task from a detailed or historical roadmap.
- Use a planner for cross-app, permission-sensitive, migration, payment, or multi-PR tasks.
- Keep changes coherent and reviewable; do not mix opportunistic refactors into a feature PR.
- Update relevant feature/development docs in the same change as behavior.
- Language of code and copy: see **Language split** below. It is not optional
  and it is not a style preference.
- Never assume an external library API is current: use pinned project versions and official documentation.

Path-scoped constraints live in `.claude/rules/*.md` and load automatically when
matching files are touched; do not restate them here or in skills.

## Keep only what is used

The repository holds code that runs, not code that might. Every line costs
someone a read, and a symbol that nothing calls is a promise the codebase does
not keep.

- **Delete, do not comment out.** Git history is the archive; a commented block
  is a dead body in the room. The same goes for a prop kept "so call sites do
  not change" and a variant nobody selects.
- **Export nothing by habit.** A symbol used only inside its own file is not
  exported. A barrel re-exports what consumers actually import, not everything
  the folder happens to define.
- **A prop that is ignored is a bug, not a deprecation.** Remove it together
  with its call sites in one change; `@deprecated` on a prop that does nothing
  only postpones the same edit and misleads whoever reads the type.
- **Check before finishing.** Each app names its own unused-code gate; for
  `apps/web` it is `knip`, described in `apps/web/CLAUDE.md`.
- **Un-exporting is the cheap half of the job.** Once a symbol is local, ESLint
  reports it if nothing uses it at all, that is the list worth deleting.

## Language split (PL/EN), check before every commit

Full rules: `docs/development/language-convention.md`. The table is here so the
rule cannot be missed by not opening that file.

| Artifact | Language |
|---|---|
| Identifiers, types, enum members and their stored values | **English** |
| Code comments and docstrings, in every app and every file type (`.ts`, `.tsx`, `.css`, `.py`, `.mjs`) | **English** |
| Test names: `it`, `describe`, `test`, `def test_`, test IDs | **English** |
| Commit messages, subject and body | **English** |
| Developer-facing text: logs, assertions, internal exceptions | **English** |
| Machine-readable error keys and codes | **English** |
| `docs/development/` | **English** |
| UI strings and any text a user can read, including backend-produced error text | **Polish** |
| URL segments and query params (the whole visible address) | **Polish** |
| PR and MR descriptions, review replies | **Polish** |
| `docs/features/`, `docs/backlog/`, `PRODUCT.md`, `DESIGN.md` | **Polish** |
| Agent instruction files: `CLAUDE.md`, `.claude/rules/**`, `.claude/skills/**`, `.claude/agents/**` | **English** |

Three traps that have already cost a correction:

1. **A Polish feature does not license a Polish comment.** The surrounding UI
   strings are Polish product copy; the comment above them is a code artifact
   and is English. The same line can legitimately hold both: an English comment
   quoting a Polish label is correct.
2. **Test names follow the code, not the product.** `it('sets 12px text')`, not
   `it('ma tekst 12 px')`: even when every assertion is about Polish copy.
3. **The boundary is `git log` in English, GitHub in Polish.** The same change
   is described twice, in two languages, on purpose.

The convention is forward-only: it does not ask you to sweep existing
non-conforming code (that is `L26-STD-02`), but everything **you** add or
rewrite conforms. Before finishing a change, re-read your own diff for comments
and test names, that is where this rule gets broken, not in identifiers.

## Mandatory routing

- API/serializer/schema/status/permission change: `drively-api-contract`.
- Backend implementation change in `apps/backend`: `drively-backend`.
- Django model or migration change: `drively-migrations`.
- User-facing web change in `apps/web`: `drively-web`.
- Failing or flaky test batch during verification: `drively-test-triage`.
- School-scoped data or role behavior: `drively-school-permissions`.
- Mobile feature or UI work in `apps/mobile`: the `expo:*` skills, `expo-router` for
  navigation, `expo-native-ui` and `expo-design-system` for screens, `expo-ui` for
  native components.
- Bug/regression/flaky behavior: `drively-debug-investigate` before editing.
- Selecting or starting a backlog task: `drively-task-intake`.
- User-visible web change before completion: `drively-browser-qa`.
- Before completion: `drively-test-and-verify`.
- Closing a single independent slice as one self-merged PR: `drively-ship-slice`.
- Before publishing a dependent PR stack: `drively-stacked-pr`.

## Git and release safety

Claude may never:
- merge a PR on its own initiative;
- push to `main` or `master`;
- force-push, rebase, cherry-pick, amend, or rewrite history;
- bypass branch protection;
- deploy, submit/update Expo/EAS, publish packages/images, or create releases;
- destroy databases, volumes, seed data, or uncommitted work.

Claude may create commits, push only `claude/*`, and create/update PR metadata.

`git pull` is allowed for keeping a branch current. Prefer `--ff-only`: a pull
that cannot fast-forward means the history diverged, and resolving that is a
decision to surface, not to merge away silently. Never pull straight into `main`
to publish someone else's work, updating a local `main` is fine, landing
changes is not.

Merging is allowed only on an explicit human instruction in the current
conversation, and only through `gh pr merge`: never a local merge into `main`
followed by a push. Approval covers the PR it was given for and does not carry
over to the next one. `main` has no branch protection on this repository, so this
instruction is the only gate that exists.

**Unattended sessions are the one standing exception** (owner's decision,
2026-08-01; extended to `drively-qa-next` on 2026-08-19). Inside
`drively-next-slice` and `drively-qa-next`, and only there, a PR may be
self-merged without a fresh instruction, because a session with nobody
present cannot get one, and every slice or turn after the first would
otherwise build on a base that never landed. Each mode has its own four
conditions, all of them, and neither mode's conditions satisfy the other's:

`drively-next-slice`:

1. the ID came from `validate-backlog.mjs --next --n3`, not from a human's or the
   agent's own reading of the queue;
2. the local gates required for the touched apps are green, and
   `validate-backlog.mjs` reports zero errors;
3. the PR closes exactly the slice it was opened for, and updates that row;
4. `gh pr merge <N> --squash`, still never a local merge into `main`.

`drively-qa-next`:

1. the obszar came from `audit-coverage.mjs --next`, not from a human's or
   the agent's own reading of `docs/qa/pokrycie.md`;
2. `check-audit-pr-scope.mjs --base main` passes against the pushed branch,
   and the diff touches `docs/backlog/launch-2026.md` in at most one row;
3. local `HEAD` matches the PR's remote `headRefOid`
   (`gh pr view <N> --json headRefOid`), so nothing merges beyond what was
   just scope-checked;
4. `gh pr merge <N> --squash`, still never a local merge into `main`.

A PR failing any condition of its own mode stays open for the human. The
exception covers the merge only: nothing else on the "may never" list is
relaxed by running unattended, and a decision the row or obszar needs is a
stop, not a judgment call the session may make for the owner.

There is no GitHub CI, the Actions workflow was removed on the owner's
instruction because billing left it permanently red without ever gating a merge.
Local gates are authoritative: the relevant `pnpm nx check` / `pnpm nx test`
targets and the `scripts/claude/*` validators. Before merging, report those local
results; a PR whose local gates pass may be merged. Do not wait for, or re-raise,
any GitHub check state, there is none.

## Secrets and data

Secrets, credentials, tenant isolation, dependency installation and the seed
rule live in `.claude/rules/security.md`. That file has no `paths` frontmatter,
so it is already in context, repeating it here is exactly the duplication this
document forbids.

## Agent discipline

- Subagents are read-only; the main agent owns every edit and all Git operations.
- Do not let multiple agents edit the same area concurrently.
- Use Sonnet for scouting, implementation, and ordinary review; use Fable/Opus for
  architecture, security, and difficult decisions. Do not reduce model quality to
  save context.
- A PR is one coherent, reviewable change that delivers real working behavior:
  the feature plus its tests and documentation, complete enough that merging it
  leaves the product in a working state. Size is not a gate. Never split a change
  into a PR that does not stand on its own, a slice that only compiles, or that
  needs its successor to be useful, costs more review than the large PR it was
  meant to avoid.
- Split when the change genuinely contains separate concerns (a schema migration
  before the feature that uses it, a shared refactor before its consumers), not
  when a counter says so. When a PR grows large, say so and explain what it
  contains; let the human decide whether to split it.
- Do not add a `Co-Authored-By` trailer or other AI authorship attribution to
  commits or PRs. Write commit messages in English and PR descriptions with
  their narrative headings in Polish, `git log` is English, GitHub is Polish
  (`docs/development/language-convention.md`). Keep only required
  machine-readable metadata keys and values unchanged.
