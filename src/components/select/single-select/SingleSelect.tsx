'use client';

import { useCallback, useId, useMemo } from 'react';

import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { cn } from '@/lib/cn';

import { normalizeOptions } from '../utils';
import type { SingleSelectProps } from './types';

const CLEAR_SELECT_VALUE = '__CLEAR__';

export const SingleSelect = <T extends readonly string[]>({
    id,
    label,
    showLabel = true,
    placeholder = 'Wybierz',
    options: optionsInput,
    value,
    onValueChange,
    allowedValues,
    disabled,
    clearOptionText = '-',
    showClearOption = true,
    containerClassName,
    triggerClassName,
    ref,
    ...props
}: SingleSelectProps<T>) => {
    const uniqueId = useId();
    const selectId = id ?? uniqueId;

    const options = useMemo(
        () => normalizeOptions(optionsInput),
        [optionsInput],
    );

    const selectedLabel = useMemo(() => {
        if (!value) return placeholder;
        return options.find((o) => o.value === value)?.label || placeholder;
    }, [options, value, placeholder]);

    const handleChange = useCallback(
        (value: string) => {
            if (disabled || !onValueChange) return;

            if (allowedValues && !allowedValues.includes(value)) {
                return onValueChange(null!);
            }

            onValueChange(value === CLEAR_SELECT_VALUE ? '' : value);
        },
        [disabled, onValueChange, allowedValues],
    );

    return (
        <div className={cn('w-full space-y-2', containerClassName)}>
            <Label
                htmlFor={selectId}
                className={cn('whitespace-nowrap', !showLabel && 'sr-only')}
                aria-invalid={props['aria-invalid']}
            >
                {label}
            </Label>

            <Select
                value={value}
                onValueChange={handleChange}
                disabled={disabled}
                {...props}
            >
                <SelectTrigger
                    id={selectId}
                    ref={ref}
                    className={cn('w-full', triggerClassName)}
                    aria-invalid={props['aria-invalid']}
                    aria-describedby={props['aria-describedby']}
                >
                    <SelectValue placeholder={placeholder}>
                        <span className="truncate">{selectedLabel}</span>
                    </SelectValue>
                </SelectTrigger>

                <SelectContent>
                    {showClearOption && !props.required && (
                        <SelectItem value={CLEAR_SELECT_VALUE}>
                            {clearOptionText}
                        </SelectItem>
                    )}

                    {options.map(({ value, disabled, label }) => (
                        <SelectItem
                            key={value}
                            value={value}
                            disabled={disabled}
                        >
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
};
