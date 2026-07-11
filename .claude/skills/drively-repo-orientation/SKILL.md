---
name: drively-repo-orientation
description: Use when starting work in an unfamiliar Drively area or when a task crosses web, mobile, backend, docs, or Nx configuration. Produces a compact map of sources of truth, affected files, tests, and commands without loading the whole repository.
allowed-tools: Read, Grep, Glob, Agent(drively-scout)
---
# Drively repo orientation

1. Read the root `CLAUDE.md` and the nearest nested `CLAUDE.md`.
2. Identify the product/domain documentation from `docs/README.md`; open only relevant files.
3. Locate current behavior, API contract, permission enforcement, tests, and Nx targets.
4. State which layer is authoritative:
   - backend and domain docs for business rules;
   - web for established product behavior;
   - API schemas for transport contracts;
   - mobile as an adapted client, not a desktop copy.
5. Return a short working set: files to inspect/edit, verification commands, dependencies, risks, and unknowns.

## Search strategy

- Default to `Read`, `Grep`, and `Glob` directly; they answer most orientation questions.
- Use `drively-scout` only when direct search does not suffice or the scope is genuinely broad.
- Launch at most one `drively-scout` per skill invocation, unless the user explicitly asks for a parallel, deep audit.
- Give the scout one tightly scoped problem, not a separate task per app.
- If the scout returns an empty or incomplete result, do not resume it or re-run it automatically; fill the gap with your own tools or state the gap explicitly.

Do not preload every feature document.

## Output limit

Keep the orientation concise: at most 15 of the most important paths, and only the information needed to start the task.
