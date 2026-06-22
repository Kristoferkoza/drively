# Time input

Use the shared `TimeInput` from `src/components/inputs/TimeInput.tsx` for time-of-day fields instead of rendering native `input type="time"` directly in feature forms. The component keeps time fields visually aligned with `Input`, grouped icon inputs and the DatePicker trigger while preserving submit-safe `HH:mm` values.

## Public API

Import the component directly from the input component file:

```tsx
import { TimeInput } from '@/components/inputs/TimeInput';
```

`TimeInput` accepts regular input props and forwards form-related attributes to the underlying text input. Values should stay in `HH:mm` format unless a specific backend contract documents a different shape. The visible value is also kept as `HH:mm`, so server actions reading `FormData` do not receive visual-only strings such as `13 : 00`.

```tsx
<TimeInput name="startTime" value={startTime} onChange={handleChange} />
```

React Hook Form forms should usually compose it through `InputFormField` so label, description, validation message, `aria-describedby` and invalid state wiring come from the shared form primitives:

```tsx
<InputFormField
    control={form.control}
    name="startTime"
    label="Godzina rozpoczęcia"
    inputComponent={TimeInput}
    required
/>
```

For paired start/end inputs, prefer `TimeRangeFormFields`. It uses `TimeInput` internally and keeps repeated availability rows consistent:

```tsx
<TimeRangeFormFields control={form.control} fromName="from" toName="to" />
```

## Accessibility rules

`TimeInput` intentionally uses a text input with a small popover for hour/minute stepping instead of relying on inconsistent native browser time pickers. Arrow keys and minute-step buttons move by 15 minutes by default; forms can pass `minuteStep` when they need a different cadence. Manual typing still accepts compact and spaced values such as `1330` or `13 : 30`, but commits them as `13:30`. Shared time schemas also strip visual whitespace before validation, so React Hook Form dialogs and server actions remain defensive even if a browser submits a manually typed value with spaces.

The clock icon is decorative and hidden from assistive technologies. Labels should be provided by `FormLabel` through `InputFormField`, or by a normal `<label htmlFor="...">` when the component is used outside React Hook Form. If a visible label is not present, pass an explicit `aria-label` to the component.

## Usage rules

Do not duplicate low-level Tailwind input classes in feature forms for time fields. Use `TimeInput` for single time inputs and `TimeRangeFormFields` for repeated from/to pairs. Forms that need both date and time should submit separate date/time fields and merge them in a schema or action layer; do not use native `input type="datetime-local"` in route code. `pnpm lint` blocks feature-code usage of native `input type="time"` and `input type="datetime-local"`. Keep time parsing and backend payload conversion in schema or action layers; the component is responsible for accessible input rendering, visual consistency and preserving submit-safe `HH:mm` values.
