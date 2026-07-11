---
name: drively-night-session
description: Manually start and govern an autonomous Drively N3 session. Defines worktree, scope, Git, plugin, stop, verification, PR and handoff rules for safe overnight work.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Edit, Write, Bash, PowerShell, Agent(drively-scout), Agent(drively-planner), Agent(drively-reviewer), Agent(drively-security-reviewer)
---
# Drively night session (N3)

## Entry checklist
- isolated worktree;
- current branch matches `claude/*`;
- one bounded task with acceptance criteria;
- known source-of-truth docs and affected apps;
- no required dependency installation, secret, migration, seed, deploy or product decision;
- verification commands are available locally.

## Operating rules
- Plan first for cross-app/risky work; use read-only subagents.
- Complete one coherent task or reviewable stack, not the entire backlog.
- Commit and push only `claude/*`; PR create/edit/comment is allowed.
- No merge, rebase, pull, cherry-pick, force-push, protected-branch push, deployment, publishing, dependency installation, migration or seed.
- Do not use browser profiles, cookies, production data or remote-control connectors.
- Heavy plugins and MCPs are disabled by `settings.night.json`; use repository code and local tests.
- Stop on ambiguous domain behavior, authorization, destructive data effects, payment behavior, external service requirements or failing infrastructure unrelated to the task.

## Handoff
Write `.claude/handoffs/<branch-slug>.md` with:
- objective and completed scope;
- branch, commits and PR URLs/numbers;
- files and behavior changed;
- checks with exact results;
- unresolved findings and risk;
- manual verification needed;
- exact next human action.

Do not claim completion without a handoff.
