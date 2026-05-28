# Date picker

Use the shared `DatePicker` from `src/components/date-picker/` for date inputs instead of native `input type="date"` controls. The component keeps visual styling aligned with the rest of the UI and supports both `single` and `range` modes.

In `range` mode the popover must stay open after the first date click and close only after the user completes the range by selecting the end date. This prevents accidental one-day ranges from closing the picker before the user can choose the second date.

Keep the trigger accessible by forwarding `aria-label` and `aria-describedby` to the button-like trigger. Do not set unsupported `aria-invalid` or `aria-required` attributes on the trigger button; use hidden inputs for native required validation and `data-invalid` for visual invalid styling. Keep the popover constrained to the viewport so the calendar remains usable on mobile and desktop screens.
