'use client';

import { useCallback, useId, useMemo } from 'react';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { cn } from '@/lib/cn';

import { SelectLabel } from '../SelectLabel';
import { getClearOptionLabel, normalizeOptions } from '../utils';
import type { SingleSelectProps } from './types';

const CLEAR_SELECT_VALUE = '__CLEAR__';

export const SingleSelect = ({
    id,
    label,
    showLabel = true,
    placeholder = 'Wybierz',
    options: optionsInput,
    value,
    onValueChange,
    disabled,
    clearOptionText,
    showClearOption = true,
    containerClassName,
    labelClassName,
    triggerClassName,
    ref,
    ...props
}: SingleSelectProps) => {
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
        (nextValue: string) => {
            if (disabled) return;

            const normalizedValue =
                nextValue === CLEAR_SELECT_VALUE ? '' : nextValue;

            onValueChange?.(normalizedValue);
        },
        [disabled, onValueChange],
    );

    return (
        <div className={cn('grid w-full gap-2', containerClassName)}>
            <SelectLabel
                htmlFor={selectId}
                label={label}
                showLabel={showLabel}
                invalid={props['aria-invalid']}
                className={labelClassName}
            />

            <Select
                value={value}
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
                            {getClearOptionLabel(clearOptionText, placeholder)}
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
