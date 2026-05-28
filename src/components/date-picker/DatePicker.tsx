'use client';

import { useState } from 'react';

import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import type { DateRange } from 'react-day-picker';

import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

export interface DateRangeValue {
    from?: string;
    to?: string;
}

type PopoverAlign = 'center' | 'end' | 'start';

interface DatePickerBaseProps {
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    placeholder?: string;
    className?: string;
    triggerClassName?: string;
    popoverClassName?: string;
    align?: PopoverAlign;
    'aria-label'?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean | 'false' | 'true';
    onBlur?: () => void;
}

interface SingleDatePickerProps extends DatePickerBaseProps {
    mode?: 'single';
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
}

interface RangeDatePickerProps extends DatePickerBaseProps {
    mode: 'range';
    value?: DateRangeValue;
    defaultValue?: DateRangeValue;
    onValueChange?: (value: DateRangeValue) => void;
    names?: {
        from?: string;
        to?: string;
    };
}

export type DatePickerProps = SingleDatePickerProps | RangeDatePickerProps;

const DATE_INPUT_FORMAT = 'yyyy-MM-dd';
const DATE_LABEL_FORMAT = 'dd.MM.yyyy';

const parseDateInputValue = (value?: string): Date | undefined => {
    if (!value) return undefined;

    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) return undefined;

    const date = new Date(year, month - 1, day);

    if (Number.isNaN(date.getTime())) return undefined;

    return date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
        ? date
        : undefined;
};

const formatDateInputValue = (date?: Date): string =>
    date ? format(date, DATE_INPUT_FORMAT) : '';

const formatDateLabel = (value?: string): string | null => {
    const date = parseDateInputValue(value);

    return date ? format(date, DATE_LABEL_FORMAT, { locale: pl }) : null;
};

const formatRangeLabel = (value: DateRangeValue): string | null => {
    const fromLabel = formatDateLabel(value.from);
    const toLabel = formatDateLabel(value.to);

    if (fromLabel && toLabel) {
        return fromLabel === toLabel ? fromLabel : `${fromLabel} – ${toLabel}`;
    }

    if (fromLabel) return `Od ${fromLabel}`;
    if (toLabel) return `Do ${toLabel}`;

    return null;
};

const datePickerTriggerClassName = cn(
    'border-input placeholder:text-muted-foreground flex w-full min-w-0 items-center justify-between gap-3',
    'rounded-md border bg-white px-4 py-3 text-left shadow-xs transition-[color,box-shadow] outline-none',
    'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
    'data-[invalid=true]:ring-destructive/20 data-[invalid=true]:border-destructive',
);

const DatePickerTrigger = ({
    id,
    disabled,
    placeholder,
    label,
    className,
    ariaLabel,
    ariaDescribedBy,
    ariaInvalid,
    onBlur,
}: {
    id?: string;
    disabled?: boolean;
    placeholder: string;
    label: string | null;
    className?: string;
    ariaLabel?: string;
    ariaDescribedBy?: string;
    ariaInvalid?: boolean | 'false' | 'true';
    onBlur?: () => void;
}) => (
    <PopoverTrigger asChild>
        <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            data-invalid={ariaInvalid === true || ariaInvalid === 'true'}
            onBlur={onBlur}
            className={cn(datePickerTriggerClassName, className)}
        >
            <span
                className={cn(
                    'truncate',
                    label ? 'text-foreground' : 'text-muted-foreground',
                )}
            >
                {label ?? placeholder}
            </span>
            <CalendarIcon
                className="text-muted-foreground size-5 shrink-0"
                aria-hidden="true"
            />
        </button>
    </PopoverTrigger>
);

const SingleDatePicker = ({
    id,
    name,
    disabled,
    required,
    placeholder = 'Wybierz datę',
    className,
    triggerClassName,
    popoverClassName,
    align = 'start',
    value,
    defaultValue = '',
    onValueChange,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    onBlur,
}: SingleDatePickerProps) => {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(defaultValue);
    const selectedValue = value ?? localValue;
    const selectedDate = parseDateInputValue(selectedValue);

    const updateValue = (nextValue: string) => {
        if (value === undefined) {
            setLocalValue(nextValue);
        }

        onValueChange?.(nextValue);
        setOpen(false);
    };

    return (
        <div className={className}>
            {name ? (
                <input
                    type="hidden"
                    name={name}
                    value={selectedValue}
                    required={required}
                    disabled={disabled}
                />
            ) : null}
            <Popover open={open} onOpenChange={setOpen}>
                <DatePickerTrigger
                    id={id}
                    disabled={disabled}
                    placeholder={placeholder}
                    label={formatDateLabel(selectedValue)}
                    className={triggerClassName}
                    ariaLabel={ariaLabel}
                    ariaDescribedBy={ariaDescribedBy}
                    ariaInvalid={ariaInvalid}
                    onBlur={onBlur}
                />
                <PopoverContent
                    className={cn(
                        'max-h-[min(420px,var(--radix-popover-content-available-height))] w-auto max-w-[calc(100vw-2rem)] overflow-auto p-0',
                        popoverClassName,
                    )}
                    align={align}
                    sideOffset={8}
                >
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) =>
                            updateValue(formatDateInputValue(date))
                        }
                        disabled={disabled}
                        defaultMonth={selectedDate}
                        locale={pl}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};

const RangeDatePicker = ({
    id,
    disabled,
    required,
    placeholder = 'Wybierz zakres dat',
    className,
    triggerClassName,
    popoverClassName,
    align = 'start',
    value,
    defaultValue = {},
    onValueChange,
    names,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    onBlur,
}: RangeDatePickerProps) => {
    const [open, setOpen] = useState(false);
    const [hasRangeStartClick, setHasRangeStartClick] = useState(false);
    const [localValue, setLocalValue] = useState<DateRangeValue>(defaultValue);
    const selectedValue = value ?? localValue;
    const selectedRange: DateRange = {
        from: parseDateInputValue(selectedValue.from),
        to: parseDateInputValue(selectedValue.to),
    };

    const updateValue = (nextValue: DateRangeValue) => {
        if (value === undefined) {
            setLocalValue(nextValue);
        }

        onValueChange?.(nextValue);

        const hasCompleteRange = Boolean(nextValue.from && nextValue.to);

        if (hasRangeStartClick && hasCompleteRange) {
            setHasRangeStartClick(false);
            setOpen(false);
            return;
        }

        setHasRangeStartClick(Boolean(nextValue.from));
    };

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);

        if (!nextOpen) {
            setHasRangeStartClick(false);
        }
    };

    return (
        <div className={className}>
            {names?.from ? (
                <input
                    type="hidden"
                    name={names.from}
                    value={selectedValue.from ?? ''}
                    required={required}
                    disabled={disabled}
                />
            ) : null}
            {names?.to ? (
                <input
                    type="hidden"
                    name={names.to}
                    value={selectedValue.to ?? ''}
                    required={required}
                    disabled={disabled}
                />
            ) : null}
            <Popover open={open} onOpenChange={handleOpenChange}>
                <DatePickerTrigger
                    id={id}
                    disabled={disabled}
                    placeholder={placeholder}
                    label={formatRangeLabel(selectedValue)}
                    className={triggerClassName}
                    ariaLabel={ariaLabel}
                    ariaDescribedBy={ariaDescribedBy}
                    ariaInvalid={ariaInvalid}
                    onBlur={onBlur}
                />
                <PopoverContent
                    className={cn(
                        'max-h-[min(420px,var(--radix-popover-content-available-height))] w-auto max-w-[calc(100vw-2rem)] overflow-auto p-0',
                        popoverClassName,
                    )}
                    align={align}
                    sideOffset={8}
                >
                    <Calendar
                        mode="range"
                        selected={selectedRange}
                        onSelect={(range) =>
                            updateValue({
                                from: formatDateInputValue(range?.from),
                                to: formatDateInputValue(range?.to),
                            })
                        }
                        disabled={disabled}
                        defaultMonth={selectedRange.from ?? selectedRange.to}
                        locale={pl}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};

export const DatePicker = (props: DatePickerProps) =>
    props.mode === 'range' ? (
        <RangeDatePicker {...props} />
    ) : (
        <SingleDatePicker {...props} />
    );
