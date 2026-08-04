# Performance budgets

`L26-RUN-05`. Three paths carry the product: the page a stranger lands on, the
screen the office keeps open all day, and the moment money changes hands. Those
are the ones with a written budget.

## The budgets

| Path | Budget (p95) | Tolerance | Measured 2026-08-04 |
| --- | --- | --- | --- |
| Public school search | 400 ms | 2.5× | p50 460 ms, **p95 776 ms** |
| School calendar, one month | 600 ms | 2.5× | p50 123 ms, p95 138 ms |
| Checkout creation | 900 ms | 2.5× | p50 223 ms, p95 269 ms |

Measured with 25 samples on Windows 11 with podman (WSL2), the backend in a
container, against `seed_demo_data --with-synthetic-school-data`. A baseline to
notice movement against, not a promise about production hardware.

**The public search does not meet its budget and the number stays at 400 ms
anyway.** Recording 800 ms because that is what it does today would turn a
defect into a specification. The cause is known and measured: 103 queries for
10 results, roughly ten per school returned. `L26-RUN-07` tracks the fix, and
until it lands the script reports that path as `drift`.

## Running the measurement

```bash
node scripts/claude/measure-path-budgets.mjs
node scripts/claude/measure-path-budgets.mjs --samples 40
node scripts/claude/measure-path-budgets.mjs --json
```

It expects a backend at `DRIVELY_API_URL` (default `http://127.0.0.1:8000`)
seeded with the demo data. **The checkout path writes**: every sample creates a
checkout session, which is why this only ever points at a development database.

Exit code is non-zero only when a path is past its tolerance. Slower than
budget is reported as `drift` and does not fail, because a laptop that is also
transcoding video is not a regression.

## Why this is a script and not a test

A query count is a property of the code and belongs in a gate that runs
everywhere — that is `tests/schools/test_panel_list_query_counts.py`, which
fails when a list starts querying per row.

A duration is a property of the machine. A timing assertion in the ordinary test
lane fails for reasons unrelated to the change under review, and a gate that
cries wolf gets switched off. That is how a performance budget usually dies, so
this one is recorded and repeatable rather than automatic.
