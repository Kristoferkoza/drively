# Date picker

Use the shared `DatePicker` from `src/components/date-picker/` for date inputs instead of native `input type="date"` controls. The component keeps visual styling aligned with the rest of the UI and supports both `single` and `range` modes. When a form needs a date and time, render separate `DatePicker` and `TimeInput` fields instead of `input type="datetime-local"` so each control keeps the same accessibility and styling rules as the rest of the app.

## Public API

Import the component and public types only from the directory entry point:

```tsx
import { DatePicker } from '@/components/date-picker';
import type { DatePickerProps, DateRangeValue } from '@/components/date-picker';
```

The picker stores values as ISO-like date strings in `yyyy-MM-dd` format. This keeps form submissions, URL filters, and API payloads independent from local time zones. The trigger displays selected dates in the Polish `dd.MM.yyyy` format.

Use `mode="single"` or omit `mode` for a single date value:

```tsx
<DatePicker
    name="birth_date"
    value={birthDate}
    onValueChange={setBirthDate}
    placeholder="Wybierz datę urodzenia"
/>
```

Use `mode="range"` for date ranges. Prefer `names.from` and `names.to` when the range is submitted through a native form, because the component renders hidden inputs for both values:

```tsx
<DatePicker
    mode="range"
    names={{ from: 'date_from', to: 'date_to' }}
    value={dateRange}
    onValueChange={setDateRange}
/>
```

## Interaction rules

In `range` mode the popover must stay open after the first date click and close only after the user completes the range by selecting the end date. This prevents accidental one-day ranges from closing the picker before the user can choose the second date.

Keep the trigger accessible by forwarding `aria-label` and `aria-describedby` to the button-like trigger. Do not set unsupported `aria-invalid` or `aria-required` attributes on the trigger button; use hidden inputs for native required validation and `data-invalid` for visual invalid styling. Keep the popover constrained to the viewport so the calendar remains usable on mobile and desktop screens.

The calendar header should keep the current month label centered and render previous/next month buttons as visible controls. The navigation toolbar is layered above the caption area, while the buttons keep their own pointer events and focus ring so they remain both visible and keyboard-accessible.

## File structure

Keep the component split by responsibility:

```text
src/components/date-picker/
├── DatePicker.tsx          Public component that chooses single or range mode.
├── SingleDatePicker.tsx    Single-date state and popover behavior.
├── RangeDatePicker.tsx     Range state and range-completion behavior.
├── DatePickerTrigger.tsx   Shared button-like trigger and calendar icon.
├── date-utils.ts           Parsing and formatting helpers for date strings.
├── styles.ts               Shared trigger and popover class names.
├── types.ts                Public and internal DatePicker prop types.
└── index.ts                Directory entry point for app imports.
```

`DatePicker.tsx`, `SingleDatePicker.tsx`, and `RangeDatePicker.tsx` are client components. Keep reusable parsing, formatting, styles, and prop types outside those files so future DatePicker variants can reuse them without growing one monolithic component file again.

Do not import internal files from route components. Route code should import from `@/components/date-picker` so internal DatePicker files can be reorganized without touching feature code.

## Plain server-action forms

Forms that submit plain `FormData` should render `DatePicker` with `id`, `name` and, when needed, `required`. The component writes the selected ISO date into a hidden input, so server actions receive the same `yyyy-MM-dd` value without reintroducing native `input type="date"` controls in route code.

## React Hook Form forms

React Hook Form screens should use `DatePickerFormField` from `src/components/form-fields` for single-date fields. This keeps labels, descriptions, validation messages and ARIA wiring aligned with other shared field adapters.
