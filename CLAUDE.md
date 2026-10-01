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
| `docs/backlog/zadania.md` | the only active task list, and the only status legend |
| `docs/backlog/propozycje.md` | findings of the parallel analysis session awaiting the owner; not a task list, the delivery loop never reads it |
| `docs/backlog` | supporting specifications: one folder per module, one flat file per refactor |

Before selecting or planning product work, read `PRODUCT.md`, `DESIGN.md`, and
the target item in `docs/backlog/zadania.md`. Then read the nearest nested
`CLAUDE.md` before changing an app. Do not load all documentation; open only the
file named in the item's `Spec` column.

A task row carries its own gates: `Bez człowieka` says whether an agent may start
without one, `Zależy od` lists full IDs, and `Bramki` names the environment the
row needs. **Order in the file is the priority**, so there is no priority column
and no phase ranking to consult.

Closing a task means **deleting its row**, and deleting its ID from every other
row's `Zależy od`. The proof is the pull request number in `git log`, which is
why there is no evidence column and no done state. This inverts how dependencies
read: a dependency is satisfied exactly when its ID is gone from the file, so
leaving a stale ID behind in someone else's `Zależy od` fails the validator
rather than quietly blocking a row forever.

## Sources of truth

1. `PRODUCT.md` defines product outcomes, scope and explicit non-goals.
2. `DESIGN.md` defines the intended experience and cross-platform UI quality.
3. `docs/backlog/zadania.md` is the only source for implementation order.
4. Backend domain rules, permission enforcement and feature documentation define business behavior.
5. The existing web panel is a reference for established behavior, not a
   requirement to copy every route to mobile.
6. The REST API and validated schemas define the transport contract.
7. Mobile adapts the capability to native navigation and interaction; launch
   parity means the same user outcome for high-frequency work, not identical UI.
8. Tests confirm behavior but do not override documented product intent when a regression has been encoded.

Detailed files in `docs/backlog` may expand acceptance criteria. They never
override the priority or sequence in `zadania.md`. If sources conflict, stop,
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

## End a session by writing down what it taught

A lesson that cost a correction, a red gate or a wasted turn is worth more than
the slice it came from, and only if the next session reads it before repeating
it. So before the session closes, put each one in the single place that gets
read at the right moment:

| What the lesson is about | Where it goes |
|---|---|
| How to carry out a step correctly | the skill that governs that step |
| A trap tied to a path or a stack | the matching `.claude/rules/*.md` |
| Something crossing apps or the whole workflow | this file |
| This machine, this owner, this repository's history | the session memory directory |

One place each. A lesson written twice goes stale in one of them and the reader
cannot tell which. A lesson that only restates what a file already says is not a
lesson; correct the stale sentence instead of adding a second one beside it.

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

## One rule, one place

Every defect the first UX audit found on a priority surface came from a rule
living in more than one layer. Closing a course did not call the eligibility
check that the certificate already used, a formal requirement had one row from
the checklist and another from the document, and "which course is the learner's
now" is decided separately in the backend, in the web panel and in the app, so a
closed course fell out of two of them at once.

- **A rule the backend decides is read, never recomputed.** A lesson carries
  `canCancel` from the server for exactly this reason: three clients used to
  disagree on the boundary.
- **A rule the interface enforces is enforced by the service too.** A disabled
  button is a convenience; the endpoint is the guarantee, and a statutory or
  financial action that trusts the button has no guarantee at all.
- **When a predicate genuinely has to exist twice** (web and mobile cannot share
  a module), it gets one named home per app and a `scripts/claude/validate-*-parity.mjs`
  that fails when the two drift. That family already pins status labels, tokens,
  notifications and print templates; a rule is no different.

## A comment says why, in one line

A comment earns its place by holding what the code cannot: a platform trap, an
answer the backend gives that the call site would not expect, a constant whose
value came from somewhere. Everything else is prose the next reader pays for.

- **One line, two when the reason genuinely needs them.** A file that opens on
  a paragraph is a file nobody reads the first line of.
- **The argument is not the reason.** Write what holds now. Why the rejected
  alternative was rejected, what the screen looked like before, and who decided
  it, all live in `git log` and the pull request, which is where the reader who
  wants them is already looking.
- **No dates, no ticket identifiers, no owner's notes in source.** A row can be
  closed and deleted from the queue while the comment quoting its id stays for
  years, and by then it points at nothing.
- **No docstring that restates the signature.** `/** Returns the user. */` over
  `getUser()` costs a line and says less than the name.
- **Some comments are read by machines.** The reason above an `eslint-disable`
  is required by the rule that allows the exception, a `@knipignore` is a
  directive, and a few files are parsed by `scripts/claude/validate-*.mjs`.
  Condense around those, never through them.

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
non-conforming code (that one-off sweep is done), but everything **you** add or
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
- One turn of the parallel analysis session (a second session in its own
  worktree): `drively-analysis-turn`.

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
over to the next one. `main` has no branch protection on GitHub. Locally,
`.githooks/pre-push` refuses any push outside `claude/*` or that is not a
fast-forward, and `pr-policy-guard.mjs` refuses a merge that is not
`gh pr merge <N> --squash --subject …` of a `claude/*` PR; whether a merge is
authorized at all is still this instruction's job.

**Unattended delivery is the first standing exception** (owner's decision,
2026-08-01, reaffirmed 2026-09-03). Inside `drively-next-slice`, and only
there, a PR may be self-merged without a fresh instruction, because a session
with nobody present cannot get one, and every turn after the first would
otherwise build on a base that never landed. All four conditions, not three:

1. the ID came from `validate-backlog.mjs --next --autonomiczne`, not from a
   human's or the agent's own reading of the list. Add `--bramki <lista>` or
   `--bez-bramek` naming the environment this session actually has, otherwise
   the selector offers a row the session cannot start;
2. the local gates required for the touched apps are green, and
   `validate-backlog.mjs` reports zero errors;
3. the PR closes exactly the row it was opened for, deleting that row and its ID
   from every `Zależy od` that named it;
4. `gh pr merge <N> --squash`, still never a local merge into `main`.

A PR failing any condition stays open for the human. The exception covers the
merge only: nothing else on the "may never" list is relaxed by running
unattended, and a decision the row needs is a stop, not a judgment call the
session may make for the owner.

**The parallel analysis session is the second** (owner's decision,
2026-09-25). Inside `drively-analysis-turn`, and only there, a PR may be
self-merged when all three hold:

1. the head branch is `claude/analysis-*`;
2. `node scripts/claude/validate-proposals-append.mjs --base origin/main` is
   green, which proves the PR only appends well-formed proposal rows, free of
   the long dash, to `docs/backlog/propozycje.md`. It is the whole gate: a
   validator red for any other reason does not hold this merge back;
3. `gh pr merge <N> --squash`.

Nothing else from that session merges. The proposals file is not a task list:
a proposal reaches `zadania.md` only through the owner.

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
