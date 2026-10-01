# Claude Code architecture for Drively

## Layers

1. `~/.claude`: personal UI/model preferences, authenticated plugin state and credentials. It is not the source of project safety rules.
2. `.claude/settings.json`: shared plugin selection, permissions, hook, worktree isolation and safe defaults.
3. `.claude/settings.local.json`: ignored machine-specific settings such as `node_modules` worktree symlinking or temporary plugin opt-outs.
4. `.claude/agents`: scout, planner, reviewer and audit subagents (`drively-scout`, `drively-planner`, `drively-reviewer`, `drively-security-reviewer`, `drively-browser-reviewer`, `drively-ux-auditor`, `drively-ux-skeptic`). None of them edits files or Git, and the ones with Bash are held to reads by the publication guard; the two browser agents still change the local app's state through the browser (`drively-ux-auditor` reports the mutations it made). A subagent never lists `Agent` among its tools: inside a subagent the type list of `Agent(...)` is ignored, so it could spawn an editing agent.
5. `.claude/skills`: cross-cutting Drively workflows. App-specific skills live under the app's own `.claude/skills` directory.
6. `CLAUDE.md`: short always-loaded routing and constraints; detailed procedures remain in skills/docs.

## Hooks

Hooks carry the rules that a prompt has already failed to enforce. Each one lives in `.claude/hooks`, ships with a test the automation gate runs, and is wired in `.claude/settings.json`.

| Hook | Event | Effect |
|---|---|---|
| `branch-guard.mjs` | `PreToolUse` on edits | Refuses an edit to a tracked file while the checkout is on `main` or `master`, with the branch step as the fix; ignored paths and files outside the repository pass. |
| `session-start.mjs` | `SessionStart` | Sets `core.hooksPath` to `.githooks` when a clone lacks it, and adds one line of context: branch, main checkout or linked worktree, uncommitted paths. |
| `checkpoint-work.mjs` | `PostToolUse` on edits | Commits the edited file as `wip: auto-checkpoint` on a `claude/*` branch so an interrupted session keeps its diff. It commits only that path (`commit -- <path>`), never what else is staged, and amends only a checkpoint no remote-tracking branch holds. |
| `language-guard.mjs` | `PostToolUse` on edits | Reports Polish comments and Polish test names in code the session just wrote. Advisory: it never blocks an edit, and it reads only the new text, because the language convention is forward-only. |
| `pr-policy-guard.mjs` | `PreToolUse` on shells | Splits the command into simple commands (so `grep "git commit"` is not a commit) and blocks: AI attribution or an em dash in a commit, tag, PR body, comment, review or squash subject; Polish outside quotation marks in `git log` text; and, through `git-safety.mjs`, a push outside `claude/*` or forced, `--no-verify`, a merge that is not `gh pr merge <N> --squash --subject …` of a `claude/*` PR, `git config core.hooksPath`, `gh auth token`; a Polish PR title, which becomes the commit subject. Inside the read-only subagents (`READ_ONLY_AGENTS` in `git-safety.mjs`) it allows only reads: git history, `gh pr view|diff`, searches, the repository validators, and writes to the temporary directory alone, because a subagent's `permissionMode` is ignored while the session runs in auto mode. It runs `check-pr-content.mjs` against a PR body. A crash or a timeout lets the command through. |

`.githooks/pre-push` is the git-side wall under the same rule: git calls it for every push, however the command was spelled, and it refuses any destination outside `refs/heads/claude/*` and any update that is not a fast-forward. The owner pushes elsewhere deliberately with `git push --no-verify`, which the guard refuses to an agent. `.claude/hooks/pre-push.test.mjs` exercises it against a temporary bare remote.

A guard that blocks is reserved for published state: an edit can be corrected, a merged commit needs a history rewrite the repository forbids. Everything else reports and lets the session continue.

## Context policy

- Load the nearest CLAUDE file, then only task-relevant docs.
- Use skills for conditional workflows and references for deeper checklists.
- Keep expensive plugin reviews manual or conditional.
- Compact with a factual handoff rather than a huge reusable prompt.

## Model policy

In the "Agent discipline" section of the root `CLAUDE.md`, which is in context
for every session. A rule about which model to reach for is no use to an agent
that has to open a document to find it.

## Starting the unattended sessions

The delivery loop runs on the main checkout, which holds the ports, the
database and the browser. Always give `/loop` an interval: without one it is
self-paced and ends by omission after one turn. Never write "finish" or "stop"
in the prompt, and no long dash, since the guard scans the whole command line.

```text
/loop 10m Wykonaj kolejną turę przez skill drively-next-slice. Ta sesja stoi na głównym checkoucie i dysponuje środowiskiem podman oraz playwright, więc selektor wywołuj z flagą --bramki podman,playwright. Pętli nie zatrzymuj, kończy ją wyłącznie warunek z §0 skilla.
```

With the Android emulator, add `mobile-toolchain` to `--bramki` and "oraz
emulatorem Androida" to the sentence. New queue rows must be merged first,
because the loop reads `main`. A clean stop between turns:
`New-Item -ItemType File .claude\runtime\stop-loop` (delete it afterwards).

The analysis session runs in a second terminal, in its own worktree. First
message:

```text
Wejdź do worktree przez EnterWorktree: jeśli istnieje .claude/worktrees/analysis, użyj path, w przeciwnym razie utwórz go z name analysis. Jeśli w worktree nie ma node_modules, utwórz przez PowerShell junction New-Item -ItemType Junction do node_modules głównego checkoutu. Potwierdź pwd i to, że git rev-parse --git-dir różni się od --git-common-dir.
```

Then:

```text
/loop 60m Wykonaj kolejną turę przez skill drively-analysis-turn. Ta sesja pracuje we własnym worktree i wykonuje wyłącznie analizy statyczne. Pętli nie zatrzymuj, kończy ją wyłącznie warunek z §0 skilla.
```

Its clean stop is `.claude\runtime\stop-analysis` in the main checkout. Before
removing that worktree, drop the link alone with `cmd /c rmdir <worktree>\node_modules`.

## External tooling policy

- Complete plugins remain namespaced plugins and are pinned/updated deliberately.
- Drively-specific policy and adaptations are committed to the repository.
- Vendor a simple external skill only when it is modified, narrowed, or lacks safe distribution.
- Record repository, ref/SHA, license, hooks, MCPs, processes and update procedure in `claude-code-third-party.md`.
