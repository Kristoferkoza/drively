---
paths:
  - "scripts/claude/**"
  - ".claude/**"
---
# Automatyzacja Claude

- Każda zmiana w `scripts/claude/**`, `.claude/hooks/**`, `.claude/agents/**`,
  `.claude/skills/**` lub plikach settings wymaga uruchomienia pełnego zestawu
  testów automatyzacji przed commitem:
  wszystkie `scripts/claude/*.test.mjs`, `.claude/hooks/*.test.mjs`,
  `node scripts/claude/validate-settings.mjs`,
  `node scripts/claude/validate-skills.mjs`,
  `node scripts/claude/validate-subagents.mjs`.
- Jedyną komendą kasującą worktree/branche agenta jest audytowany
  `node scripts/claude/cleanup-agent-worktrees.mjs`; nigdy nie używaj
  `git worktree remove --force`, `git branch -D` ani ręcznego kasowania.
- Dry-run cleanupu musi być jednoznacznie oznaczony jako próbny; cleanup nigdy
  nie maskuje pierwotnego błędu sesji.
- O własności worktree decyduje branch (`claude/*`, `worktree-agent-*`), nie
  katalog; obce worktree są raportowane, nietykane.
- Zaostrzenia guarda komend (`.claude/hooks/guard-command.mjs`) dodawaj razem z
  przypadkami testowymi w `guard-command.test.mjs`; nie rozszerzaj regexów tak,
  by blokowały bezpieczne komendy.
- Nowy skill lub subagent musi przejść walidatory zanim trafi do PR-a.
