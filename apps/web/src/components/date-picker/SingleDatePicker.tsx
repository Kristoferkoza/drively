'use client';

import { useState } from 'react';

import { pl } from 'date-fns/locale';

import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent } from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { DatePickerTrigger } from './DatePickerTrigger';
import {
    buildDatePickerDisabledMatcher,
    formatDateInputValue,
    formatDateLabel,
    parseDateInputValue,
} from './date-utils';
import { datePickerPopoverClassName } from './styles';
import type { SingleDatePickerProps } from './types';

export const SingleDatePicker = ({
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
    disablePastDates,
    disableFutureDates,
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
            {name && (
                <input
                    type="hidden"
                    name={name}
                    value={selectedValue}
                    required={required}
                    disabled={disabled}
                />
            )}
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
                    className={cn(datePickerPopoverClassName, popoverClassName)}
                    align={align}
                    sideOffset={8}
                >
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) =>
                            updateValue(formatDateInputValue(date))
                        }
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
