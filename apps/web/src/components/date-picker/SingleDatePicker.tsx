'use client';

import { useMemo, useState } from 'react';

import { getLocalTimeZone, today } from '@internationalized/date';
import { pl } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import {
    DateField,
    DateInput,
    DateSegment,
    I18nProvider,
} from 'react-aria-components';

import { dateSegmentClassName } from '@/components/inputs/date-segment';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import {
    buildDatePickerDisabledMatcher,
    formatDateInputValue,
    parseDateInputValue,
    toCalendarDateValue,
} from './date-utils';
import {
    datePickerPopoverClassName,
    datePickerTriggerClassName,
} from './styles';
import type { SingleDatePickerProps } from './types';

// Typed as dd.mm.rrrr or picked from the calendar behind the icon: a date copied
// from paper is faster on the keyboard, a date near today on the calendar.
export const SingleDatePicker = ({
    id,
    name,
    disabled,
    required,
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
    disablePastDates,
    disableFutureDates,
}: SingleDatePickerProps) => {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(defaultValue);
    const selectedValue = value ?? localValue;
    const selectedDate = parseDateInputValue(selectedValue);
    // react-aria compares the controlled value by reference: a fresh object per
    // render reset the half-typed segments on every keystroke.
    const fieldValue = useMemo(
        () => toCalendarDateValue(selectedValue),
        [selectedValue],
    );
    const fieldName = ariaLabel ?? 'Data';
    const todayValue = today(getLocalTimeZone());

    const updateValue = (nextValue: string) => {
        if (value === undefined) {
            setLocalValue(nextValue);
        }

        onValueChange?.(nextValue);
    };

    return (
        <div className={cn('relative', className)}>
            {name && (
                <input
                    type="hidden"
                    name={name}
                    value={selectedValue}
                    required={required}
                    disabled={disabled}
                />
            )}
            {/* Modal, so a calendar taller than the space left keeps the wheel: a modal
                dialog's scroll lock otherwise swallows it, the calendar being portalled out. */}
            <Popover modal open={open} onOpenChange={setOpen}>
                <I18nProvider locale="pl-PL">
                    <DateField
                        id={id}
                        aria-label={fieldName}
                        aria-describedby={ariaDescribedBy}
                        value={fieldValue}
                        onChange={(date) =>
                            updateValue(date ? date.toString() : '')
                        }
                        onBlur={onBlur}
                        isDisabled={disabled}
                        // Undefined, not false, while valid: a controlled false
                        // switches off react-aria's own min and max check.
                        isInvalid={
                            ariaInvalid === true || ariaInvalid === 'true'
                                ? true
                                : undefined
                        }
                        minValue={disablePastDates ? todayValue : undefined}
                        maxValue={disableFutureDates ? todayValue : undefined}
                        validationBehavior="aria"
                        granularity="day"
                        shouldForceLeadingZeros
                    >
                        <PopoverAnchor asChild>
                            <DateInput
                                className={cn(
                                    datePickerTriggerClassName,
                                    'focus-within:border-ring focus-within:focus-ring justify-start pr-12',
                                    'has-data-[disabled=true]:pointer-events-none has-data-[disabled=true]:opacity-50',
                                    triggerClassName,
                                )}
                            >
                                {(segment) => (
                                    <DateSegment
                                        segment={segment}
                                        className={dateSegmentClassName}
                                    />
                                )}
                            </DateInput>
                        </PopoverAnchor>
                    </DateField>
                </I18nProvider>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        disabled={disabled}
                        aria-label={`${fieldName}: wybierz z kalendarza`}
                        className="text-muted-foreground hover:text-foreground focus-visible:focus-ring absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-md disabled:pointer-events-none"
                    >
                        <CalendarIcon className="size-5" aria-hidden="true" />
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    className={cn(datePickerPopoverClassName, popoverClassName)}
                    align={align}
                    sideOffset={8}
                >
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => {
                            updateValue(formatDateInputValue(date));
                            setOpen(false);
                        }}
                        disabled={buildDatePickerDisabledMatcher(disabled, {
                            disablePastDates,
                            disableFutureDates,
                        })}
                        defaultMonth={selectedDate}
                        locale={pl}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};
