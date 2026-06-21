'use client';

import { useCallback, useId, useMemo, useState } from 'react';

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
    defaultValue = '',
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
    const [localValue, setLocalValue] = useState(defaultValue);

    const options = useMemo(
        () => normalizeOptions(optionsInput),
        [optionsInput],
    );

    const currentValue = value ?? localValue;

    const selectedLabel = useMemo(() => {
        if (!currentValue) return placeholder;
        return (
            options.find((o) => o.value === currentValue)?.label || placeholder
        );
    }, [options, currentValue, placeholder]);

    const handleChange = useCallback(
        (nextValue: string) => {
            if (disabled) return;

            const normalizedValue =
                nextValue === CLEAR_SELECT_VALUE ? '' : nextValue;

            if (allowedValues && !allowedValues.includes(normalizedValue)) {
                if (value === undefined) setLocalValue('');
                onValueChange?.(null!);
                return;
            }

            if (value === undefined) setLocalValue(normalizedValue);
            onValueChange?.(normalizedValue as never);
        },
        [disabled, onValueChange, allowedValues, value],
    );

    return (
        <div className={cn('grid w-full gap-2', containerClassName)}>
            <Label
                htmlFor={selectId}
                className={cn('whitespace-nowrap', !showLabel && 'sr-only')}
                aria-invalid={props['aria-invalid']}
            >
                {label}
            </Label>

            <Select
                value={currentValue}
                onValueChange={handleChange}
                disabled={disabled}
                {...props}
            >
                <SelectTrigger
                    id={selectId}
                    ref={ref}
                    className={cn(
                        'w-full max-w-full min-w-0',
                        triggerClassName,
                    )}
                    aria-invalid={props['aria-invalid']}
                    aria-describedby={props['aria-describedby']}
                >
                    <SelectValue placeholder={placeholder}>
                        <span className="truncate">{selectedLabel}</span>
                    </SelectValue>
                </SelectTrigger>

                <SelectContent
                    position="popper"
                    className="w-(--radix-select-trigger-width) max-w-[calc(100vw-2rem)]"
                >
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
