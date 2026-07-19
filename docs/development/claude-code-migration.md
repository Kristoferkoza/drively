# Migration and rollback

## Migration sequence

1. Create a normal backup branch or copy of the current `.claude` directory. Do not expose it in a PR if it contains secrets.
2. Copy the `apply/` tree into the repository and review the diff before running Claude.
3. Keep `.claude/settings.local.json` local; Git should ignore it.
4. Run the hook test and JSON validation scripts.
5. Start Claude once interactively and inspect `/plugin list`, `/skills`, `/agents`, `/hooks` and `/permissions`.
6. Remove duplicate user/local plugin installations only after confirming the project-scoped installation works.
7. Authenticate Expo MCP only if needed; do not add tokens to project files.
8. Test one read-only task, one small edit, one denied command, one `claude/*` commit/push in a disposable branch, and one PR draft/update.
9. Pilot TypeScript LSP; disable it locally if it is noisy or unstable.
10. Add external components in separate commits: pinned motion skill, then Impeccable pilot, then optional references.

## Rollback

1. Exit Claude sessions.
2. Restore the previous `.claude/settings.json`, CLAUDE files and `.gitignore` from Git.
3. Remove or disable the new project plugins through `/plugin` if they were installed.
4. Restore the prior local settings backup.
5. Remove any disposable Claude worktrees with normal Git commands after confirming they contain no uncommitted work.
6. Run `claude doctor`, `/plugin list`, `/skills`, `/hooks` and `/permissions`.
7. Do not delete branches or worktrees automatically from Claude.

Each external plugin/skill update must be its own reversible commit with the previous ref recorded.
