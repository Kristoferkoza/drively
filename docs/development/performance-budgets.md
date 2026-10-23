# Performance budgets

Four screens carry the pilot, and they are the four the office keeps open all
day. Those are the ones with a written budget. The identifiers below are the
ones `PATH_BUDGETS` uses, so a row here and a line of output name the same path.

## The budgets

| Path                               | Budget (p95) | Tolerance | Measured 2026-09-16    |
| ---------------------------------- | ------------ | --------- | ---------------------- |
| `school-calendar-month`            | 600 ms       | 2.5×      | p50 114 ms, p95 131 ms |
| `school-students-list`             | 600 ms       | 2.5×      | p50 128 ms, p95 134 ms |
| `school-operations-inbox`          | 600 ms       | 2.5×      | p50 285 ms, p95 400 ms |
| `school-outstanding-documentation` | 600 ms       | 2.5×      | p50 71 ms, p95 87 ms   |

Measured with 25 samples on Windows 11 with podman (WSL2), the backend in a
container, against `seed_demo_data --with-synthetic-school-data`: 107 courses,
292 lessons in the measured month and 346 outstanding documentation entries. The
size matters more than the milliseconds, because a baseline taken on empty lists
would look excellent and mean nothing.

One budget for all four because they are one kind of page, a scoped list the
panel renders on every visit. The budget is a target, not a record of the day:
writing down whatever a path happened to do would turn a defect into a
specification. The operations inbox is the one to watch, at two thirds of its
budget while the other three sit under a quarter.

**Paths the pilot does not serve have no budget here.** The public search and
the checkout were measured until the product became a single-school CRM. The
search answers 404 whenever `FEATURE_MARKETPLACE` is off, which is the default,
so its budget described a route nobody could reach.

## Running the measurement

```bash
node scripts/claude/measure-path-budgets.mjs
node scripts/claude/measure-path-budgets.mjs --samples 40
node scripts/claude/measure-path-budgets.mjs --json
```

It expects a backend at `DRIVELY_API_URL` (default `http://127.0.0.1:8000`)
seeded with the demo data, and signs in as the demo owner of the school named by
`DRIVELY_SCHOOL_SLUG`. Every path reads; none of them writes.

The exit code is non-zero when a path is past its tolerance **or when a path
produced no usable sample at all**. The second half is the one that was missing:
a route answering 404 used to be reported as `unmeasured` and exit 0, so a run
that measured nothing looked exactly like a run that measured everything.
Slower than budget is still reported as `drift` and still does not fail, because
a laptop that is also transcoding video is not a regression.

## Why this is a script and not a test

A query count is a property of the code and belongs in a gate that runs
everywhere, that is `tests/schools/test_panel_list_query_counts.py`, which
fails when a list starts querying per row.

**A new panel list is added to that guard in the same change that ships it.**
The file is the list of what is protected, so a list missing from it is
unguarded rather than safe, and the N+1 gets found by a school with a full
register instead of by the suite. Grow the dimension the list actually serves:
rows for most of them, but entries per instructor for the queue tiles and
offers per school for a profile.

The rule is enforced by the file itself: its last two tests walk the URL
conf, take every panel view that reads `limit` and `offset` through a
`PagedQuerySerializer` or whose `get` serializes a whole collection with
`many=True`, and fail when one has neither a guard in the file nor a reason in
`UNGUARDED_BY_DESIGN`, or when a reason names a list that is guarded or gone.
A list a view assembles another way (the office boards, the availability
roster, the training register) escapes the check and is added by hand.

A duration is a property of the machine. A timing assertion in the ordinary test
lane fails for reasons unrelated to the change under review, and a gate that
cries wolf gets switched off. That is how a performance budget usually dies, so
this one is recorded and repeatable rather than automatic.
