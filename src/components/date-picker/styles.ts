import { cn } from '@/lib/cn';

export const datePickerTriggerClassName = cn(
    'border-input placeholder:text-muted-foreground flex w-full min-w-0 items-center justify-between gap-3',
    'dark:bg-input/30 rounded-md border bg-white px-4 py-3 text-left shadow-xs transition-[color,box-shadow] outline-none',
    'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
    'data-[invalid=true]:ring-destructive/20 dark:data-[invalid=true]:ring-destructive/40 data-[invalid=true]:border-destructive',
);

export const datePickerPopoverClassName =
    'max-h-[min(420px,var(--radix-popover-content-available-height))] w-auto max-w-[calc(100vw-2rem)] overflow-auto p-0';
