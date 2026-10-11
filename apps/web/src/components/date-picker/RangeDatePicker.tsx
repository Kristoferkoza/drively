'use client';

import { useState } from 'react';

import { pl } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';

import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent } from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { DatePickerTrigger } from './DatePickerTrigger';
import {
    buildDatePickerDisabledMatcher,
    formatDateInputValue,
    formatRangeLabel,
    parseDateInputValue,
} from './date-utils';
import { datePickerPopoverClassName } from './styles';
import type { DateRangeValue, RangeDatePickerProps } from './types';

export const RangeDatePicker = ({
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
    disablePastDates,
    disableFutureDates,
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
            {names?.from && (
                <input
                    type="hidden"
                    name={names.from}
                    value={selectedValue.from ?? ''}
                    required={required}
                    disabled={disabled}
                />
            )}
            {names?.to && (
                <input
                    type="hidden"
                    name={names.to}
                    value={selectedValue.to ?? ''}
                    required={required}
                    disabled={disabled}
                />
            )}
            {/* Modal, so a calendar taller than the space left keeps the wheel: a modal
                dialog's scroll lock otherwise swallows it, the calendar being portalled out. */}
            <Popover modal open={open} onOpenChange={handleOpenChange}>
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
                    className={cn(datePickerPopoverClassName, popoverClassName)}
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
                        disabled={buildDatePickerDisabledMatcher(disabled, {
                            disablePastDates,
                            disableFutureDates,
                        })}
                        defaultMonth={selectedRange.from ?? selectedRange.to}
                        locale={pl}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};
