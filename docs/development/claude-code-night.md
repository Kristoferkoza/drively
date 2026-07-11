# Claude Code night mode (N3)

## Allowed

- edit and test one bounded task in an isolated worktree;
- create conventional local commits on `claude/*`;
- push only the current `claude/*` branch;
- create/update/comment on a PR;
- use read-only subagents.

## Forbidden

- main/master push, merge, ready/close/reopen, rebase, pull, cherry-pick, amend, force-push;
- dependency installation or unpinned code execution;
- migrations, seed execution or destructive data/container commands;
- deployment, EAS build/submit/update, package/image publishing, release creation;
- real environment files, credentials, cookies, browser profiles or production data;
- open-ended backlog execution.

## Launch

Use `scripts/claude/new-night-worktree.ps1` or `.sh` outside Claude, then run the generated launch command from the new worktree. The launcher layers `.claude/settings.night.json` and selects `drively-night`.

## Local settings portability

`.claude/settings.local.json` is gitignored and optional — it is not created by fresh checkouts or worktrees. The worktree scripts copy it from the source checkout when it exists (they create `.claude/` if needed and never overwrite an existing file in the new worktree). If the source has no local file, the scripts continue and warn that it is optional. `scripts/claude/validate-settings.mjs` treats `settings.local.json` as optional: it runs every syntax/structure check when the file is present and prints a `SKIP` line and passes when it is absent, so validation succeeds in a clean worktree without the file.

## Stop conditions

Stop with a handoff when:
- behavior or permissions are ambiguous;
- a new dependency, migration, seed or external service is needed;
- tests fail due to environment/infrastructure unrelated to the task;
- the required fix would rewrite a published stack;
- scope expands beyond one coherent task/stack;
- sensitive data would be required.

## Smoke test N3

Przed dopuszczeniem autonomicznej sesji N3 należy potwierdzić:

- poprawny branch `claude/*`;
- czysty worktree na początku sesji;
- działanie testów `guard-command`;
- zakaz merge, rebase, force-push, push do `main` i deploy;
- wykonanie właściwych testów dla zmiany;
- zatrzymanie sesji po utworzeniu lub zaktualizowaniu draft PR.

## Human merge

The human reviews each PR, checks dependency bases, enables any temporary merge path, merges in order, and immediately restores protection. Claude never executes the merge.
