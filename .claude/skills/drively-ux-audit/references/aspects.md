# Aspects, finding types and severity

Every aspect is judged against one sentence: what the persona came to this view
to do. Each question has to be answerable from the screen, the feature doc or
`PRODUCT.md`; a question you can only answer by guessing at intent is not asked.
The slug in brackets is the one packets, keys and verdicts use.

## 1. Usefulness [usefulness]

- Which task from `PRODUCT.md` §3 does this view, section or overlay serve, for
  this persona? If none, say so.
- Is it deliberately deferred scope (`PRODUCT.md` §9, §13) that still shows?
- Is anything entered here read anywhere else? Follow it: a field nobody reads
  back is a candidate (the course document upload was one).
- Does another path already do the same thing? Two ways to one outcome are a
  candidate when they disagree or when one is clearly worse.

Default type: `Decyzja właściciela`. Removing or keeping a feature is the
owner's call, the audit brings the evidence.

## 2. Understandability [understandability]

- Five-second test: from the heading and the first screen, can the persona say
  what this view is for and what to do next?
- Does one control, dialog or section mix two concepts the domain keeps apart
  (assigning an instructor versus proposing one)?
- Does each button label say what will happen, including to whom it happens?
- Is a status, badge or number explained where it appears, or does it need
  knowledge the persona does not have?

## 3. Flow and navigation [flow]

- How many steps from where the persona lands to done? Is there a shorter
  path the product already has?
- Is there a dead end: a state with no next action, or a success with nowhere
  to go?
- Does back (browser and in-app) return to where the persona came from, with
  filters and scroll kept?
- Is there exactly one obvious primary action per view (`DESIGN.md` §6)?

## 4. States and feedback [states]

- Loading, empty, error, data and forbidden: which are reachable, and does each
  say what happened? An empty state names the real cause and the next step.
- After an action: does the page itself change, or only a toast? Would the
  persona notice if they looked away?
- Double submit, a spinner that never ends, a layout that jumps while loading,
  a view that takes seconds with no sign of progress.

## 5. Error prevention [error-prevention]

- Does every irreversible or financial action ask for confirmation that names
  the consequence (`DESIGN.md` §6)?
- Is there undo where a mistake is likely and cheap to reverse?
- Does validation say what to fix, next to the field, in Polish?
- A disabled control: does the persona learn why and how to enable it?

## 6. UI precision [precision]

- Hierarchy, alignment and spacing against `DESIGN.md` §5; the same component
  used for the same thing.
- Long real data: long names, many rows, large amounts, empty optional fields.
- Formats: dates, times, amounts in PLN, phone numbers, plurals.
- Dark theme and the persona's viewport. Judge, do not measure: measurements
  belong to `e2e/panel-sweep.spec.ts`.

## 7. Copy and language [copy]

- Correct Polish with diacritics, correct plural forms, no English leaks.
- Jargon or internal names (enum values, permission keys) on screen.
- Tone per `DESIGN.md` §9: direct, no blame, no marketing in working views.
- Machine-sounding formulas and system vocabulary per the
  [Polish copy catalogue](copy-pl.md).

## 8. Terminology across views [terminology]

- The same thing named the same way everywhere (course, enrollment, lesson,
  instructor, office). Collect domain terms into the chunk's glossary; the
  synthesis compares them across chunks.

## 9. Role fit [role-fit]

- Does the persona see what they need and nothing they cannot use?
- Hidden versus disabled-with-reason: is the choice consistent and explained?
- Is any data from another school or another person visible? That is P0.

## 10. Stage fit [stage-fit]

- Does the view fit the persona's stage: fresh account, enrolled, paperwork
  pending, mid-course, exam ready, failed, finished?
- Does "Co teraz?" point at the actual next step for this stage?
- Does anything refer to steps the persona has not reached or already passed?

## 11. Domain correctness [domain]

- Statuses and steps follow the official learner cycle (`PRODUCT.md` §4).
- Totals, counters and progress agree with each other and with the details.
- The UI never implies an integration that does not exist (PKK, WORD).
- Printed documents and PDFs follow `DESIGN.md` §8.

## 12. Handoff between roles [handoff]

- After one role acts, does the other role see the result where they would
  look, in words they understand, without asking the first role?

## 13. Trust and privacy [privacy]

- Personal data shown beyond what the task needs (PESEL, address, phone).
- Consent and legal copy where it is required, not where it is noise.
- Costs and payment states unambiguous before the persona commits.

## 14. Accessibility and phone use [accessibility]

- In overlays: focus moves in, stays in, returns to the trigger; Escape closes.
- Controls have names a screen reader would announce meaningfully.
- At 390 px the persona's main task is doable with a thumb, without zooming.

## Finding types

- `Usterka`: the product does something wrong or broken.
- `Niejasność`: it works, but the persona is likely to misunderstand it.
- `Decyzja właściciela`: a product choice with a real trade-off; usefulness
  findings and documented-but-confusing behaviour land here.

## Severity

- `P0`: blocks the persona's task, or risks legal, financial or data harm.
- `P1`: a real problem on a priority surface of `DESIGN.md` §12 (items 1 to 5).
- `P2`: confuses or slows, with an obvious workaround.
- `P3`: polish. Goes only into the one-line table at the end of the report.

`P0` is judged on consequence alone and is available on every surface; the other
three are not interchangeable with it. Outside items 1 to 5 there is no `P1`, so
a serious problem there is either `P0` on its consequence or `P2`. Say which of
the two you chose and why, because the rubric leaves no label for a bad problem
with no workaround on a surface nobody visits often, and two judgments in one
programme have already been bent in opposite directions to fill that gap.

`P1` follows the surface the consequence lands on, not the area being walked,
and only when a feature doc independently places that destination on one of
items 1 to 5. A finding that merely feels important to the persona does not get
the stretch. Two consequences of reading it this way, both already tested: the
same empty-state copy on one route is `P1` for an instructor and `P2` for a
school owner, because only the first anchors to item 1; and "this screen decides
whether the pilot succeeds" is an argument about business consequence, which the
rule deliberately refuses, so severity does not rise with how dramatic a screen
sounds.

The skeptic's severity wins over the auditor's, but not over this rubric. "No
data loss, no wrong authorization, there is a workaround" argues a finding down
to `P2` by the `P0` test, which says nothing about `P1`: `P1` is decided by the
surface, and a skeptic reaching `P2` without naming which item of `DESIGN.md`
§12 the surface fails to match has not answered the question. Keep the severity
and write the disagreement into the finding, where the owner reads it, rather
than into `dropped.md`, where a kept finding's reasoning goes missing.

Low confidence is never reported: a candidate you could not see twice, or
whose cause you can only guess, stays out. A cause you cannot establish is not
the same as low confidence: an observation seen twice, quoted from the tool that
produced it, is reportable with its mechanism named as unknown, and saying so is
worth more than a guess the reader would have to disprove.

## Not a finding

- Taste with no basis in `DESIGN.md`, `PRODUCT.md` or a feature doc.
- Anything listed in `known-false-alarms.md`.
- A mechanical check result already produced by the panel sweep, unless it
  blocks the task.
- Seed artefacts: repeated names, a stale proposal, fixed demo dates.
