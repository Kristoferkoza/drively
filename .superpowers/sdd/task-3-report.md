### Task 3 Report: Wire editability + draft routing + page self-scope (B2a)

**Status:** DONE

---

## Files changed

### 1. `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/InstructorScheduleCalendar.tsx`

- Added imports: `useCallback` from `react`; `ScheduleCalendarEvent` type from `@/components/schedule-calendar`; `AvailabilityDateException` from `@/lib/availability`; `WeeklyAvailability` from `@/lib/time`; `isOwnWeeklyGrafikEditable` from `../lib/grafik-drag`; `GrafikDragConfirmDialog` from `./GrafikDragConfirmDialog`.
- Extended `InstructorScheduleCalendarProps` with `selfScoped: boolean`, `weeklyAvailability: WeeklyAvailability | null`, `dateExceptions: AvailabilityDateException[]`.
- Added `isEventEditable` useCallback combining `isScheduleCalendarEventEditable(event) || isOwnWeeklyGrafikEditable(event, { selfScoped, weeklyAvailability })`, deps `[selfScoped, weeklyAvailability]`.
- Split `draft` into `grafikDraft` (type `instructor_availability`) and `lessonDraft` (everything else).
- Pass `isEventEditable={isEventEditable}` to `<ScheduleCalendar>` (replaces bare function ref).
- Render `<LessonDragConfirmDialog draft={lessonDraft} …/>` and `<GrafikDragConfirmDialog schoolUuid={schoolUuid} draft={grafikDraft} weeklyAvailability={weeklyAvailability} dateExceptions={dateExceptions} onClose={…}/>`.

### 2. `src/app/(dashboard)/szkoly/[uuid]/lekcje/kalendarz/page.tsx`

- Added `getMyInstructorAvailability` to the import from `../../lib/api`.
- After `selectedInstructorUuid` is derived: compute `selfScoped` via `calendar.instructors.find(i => i.uuid === selectedInstructorUuid)?.isCurrentUser === true`.
- Load `ownAvailability = selfScoped ? await getMyInstructorAvailability(uuid) : null`.
- Pass `selfScoped`, `weeklyAvailability={ownAvailability?.weeklyAvailability ?? null}`, `dateExceptions={ownAvailability?.dateExceptions ?? []}` to `<InstructorScheduleCalendar>`.

---

## Signature verifications (pre-edit)

- `getMyInstructorAvailability(uuid: string): Promise<InstructorAvailabilityProfile | null>` — returns `{ weeklyAvailability, dateExceptions, uuid, name, email, categories }`. Shape matches brief exactly.
- `calendar.instructors` elements have `isCurrentUser: boolean` — confirmed in `rawSchoolCalendarInstructorSchema`.
- `isOwnWeeklyGrafikEditable(event, { selfScoped, weeklyAvailability })` — matches Task 1 signature in `grafik-drag.ts`.
- `GrafikDragConfirmDialog` props: `{ schoolUuid, draft, weeklyAvailability, dateExceptions, onClose }` — matches Task 2 implementation.

No deviations from the brief. All referenced types and functions match their actual signatures.

---

## Commands run

| Command | Result |
|---|---|
| `pnpm check` (typecheck + lint + format:check) | PASS |
| `pnpm test` | PASS — 280/280 |

---

## Commit

`a8c6b4cf feat(calendar): enable own-grafik drag on the lessons calendar (B2a)`

---

## Self-review

- `isEventEditable` is a stable `useCallback` — no identity churn on unrelated re-renders.
- Grafik dialog receives `weeklyAvailability` (needed to derive the mutation payload) and `dateExceptions` (needed for the preview/conflict check) — both come straight from the page's `ownAvailability` nullable fetch.
- When `selfScoped` is false, `isOwnWeeklyGrafikEditable` always returns false so grafik blocks remain non-draggable; `ownAvailability` is null so the extra fetch is skipped entirely.
- Only the two files specified by the brief were modified; no other calendar behaviour was touched.

## Concerns

None. No deviations, no surprises.

---

## Review fixes

**Commit:** `b8c919d0 fix(calendar): honor grafik one-time lesson conflicts + foreground own grafik (B2a)`

### Fix 1 — Honor lesson conflicts in the one-time path

**File:** `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/GrafikDragConfirmDialog.tsx`

**Problem:** After `previewMyAvailabilityDateExceptionsAction` returned `{ success: true, preview: AvailabilityChangePreview }`, the code proceeded straight to `createMyAvailabilityDateExceptionsAction` without inspecting the preview payload, making the preview round-trip dead code for conflict detection.

**Fix:** After the `preview.success === false` branch, added a second guard:

```ts
if (preview.preview.hasLessonConflicts) {
    setPending(false);
    setActiveAction(null);
    toast.error(
        'Nie można skrócić grafiku — w tym czasie jest zaplanowana jazda. Najpierw przełóż lub odwołaj jazdę.',
    );
    return;
}
```

`create` is only called when both guards pass. Existing `preview.success === false` error branch is unchanged.

**Exact conflict field used:** `preview.preview.hasLessonConflicts` (field `hasLessonConflicts: boolean` on `AvailabilityChangePreview`, confirmed from `src/lib/availability/schemas.ts` line 53 and the action return type `{ success: true; preview: AvailabilityChangePreview }` in `availability-actions.ts` line 25).

---

### Fix 2 — Promote own grafik to foreground block when self-scoped

**File:** `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/InstructorScheduleCalendar.tsx`

**Problem:** Own weekly grafik rendered as `background-overlay` (set by `withSchoolScheduleCalendarVisualRoles` in the page before passing events). No visual cue that the block is interactive; could sit under foreground lesson cards.

**Fix:** Added `useMemo` after `isEventEditable`:

```ts
const mappedEvents = useMemo(
    () =>
        events.map((event) =>
            isOwnWeeklyGrafikEditable(event, { selfScoped, weeklyAvailability })
                ? { ...event, visualRole: 'event' as const }
                : event,
        ),
    [events, selfScoped, weeklyAvailability],
);
```

- `mappedEvents` is passed to both `<ScheduleCalendar events={mappedEvents}>` and `createBookableSlotCalendarRenderers({ calendarEvents: mappedEvents })` for consistency.
- `isBlocking` is never touched — the spread only overrides `visualRole`.
- `isEventEditable` callback still uses `isOwnWeeklyGrafikEditable` independently (operates on the original `event` from the draft, not the mapped list) — no regression there.
- `visualRole` is `optional` on `ScheduleCalendarEvent` (types.ts line 115), so the override is type-safe and TypeScript accepts it without casts.

---

### Commands run

| Command | Result |
|---|---|
| `pnpm check` (typecheck + lint + format:check) | PASS |
| `pnpm test` | PASS — 280/280 |

### Files changed

- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/GrafikDragConfirmDialog.tsx` — +10 lines (conflict guard + toast)
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/InstructorScheduleCalendar.tsx` — +18 lines (useMemo import, mappedEvents, two prop updates)

### Concerns

None. TypeScript, ESLint, Prettier, and all 280 unit tests green. `isBlocking` untouched — bookable-slot creation inside available hours unaffected.
