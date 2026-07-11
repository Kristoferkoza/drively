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

Use `drively-scout` when broad repository search is needed. Do not preload every feature document.
