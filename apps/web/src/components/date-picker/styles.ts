import { selectTriggerClassName } from '@/components/select/trigger';

// A date field is a control that opens a list, so it wears the same closed state
// as the selects next to it on the form.
export const datePickerTriggerClassName = selectTriggerClassName(
    'default',
    'w-full min-w-0 text-left placeholder:text-muted-foreground disabled:pointer-events-none data-[invalid=true]:ring-destructive/20 dark:data-[invalid=true]:ring-destructive/40 data-[invalid=true]:border-destructive',
);

export const datePickerPopoverClassName =
    'max-h-[min(420px,var(--radix-popover-content-available-height))] w-auto max-w-[calc(100vw-2rem)] overflow-auto p-0';
