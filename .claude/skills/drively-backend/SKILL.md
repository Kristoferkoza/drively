---
name: drively-backend
description: Use when implementing or modifying Drively backend behavior in Django - models, services, selectors, DRF views, management commands, or container config in apps/backend. Gives the layered implementation procedure and container verification path.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-scout)
---
# Drively backend

How to implement a backend change:

1. Find the right layer: the DRF view (`apps/backend/apps/<domain>/api`), the
   serializer, the service or selector, the model. Domain logic goes in the
   service, not in the view and not in the serializer.
2. If the change touches an endpoint, a serializer, a status or a permission,
   run `drively-api-contract` first. If it touches school data, run
   `drively-school-permissions`.
3. If you change a model, run `drively-migrations` before committing.
4. Write the test together with the behaviour, in
   `apps/backend/tests/<area>/`, using the helpers from `tests/helpers/`.
5. Verify iteratively: one pytest file first, then the whole fast lane.
   - main checkout: `pnpm nx check backend`, and `pnpm nx test backend` when
     there is database risk;
   - isolated worktree: `scripts/claude/backend-worktree-check.ps1 test-fast <pytest path>`
     (Windows) or `scripts/claude/backend-worktree-check.sh` (Unix), then the
     `check` lane at the end.
6. Containers: the `drively-backend` compose project publishes the backend on
   8000 and Postgres on 5432. The configuration smoke test is
   `podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml config --services`.

Example input: "add a `cancelled_reason` field to the lesson and return it in
the API".
Result: service plus migration plus serializer plus permission and contract
tests in one slice, verified through the wrapper, with
`docs/development/api.md` updated.
