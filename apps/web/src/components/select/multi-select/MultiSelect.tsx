'use client';

import { useCallback, useId, useMemo } from 'react';

import { ChevronDownIcon } from 'lucide-react';

import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { SelectOptionRow } from '../option-row';
import { selectTriggerClassName, selectTriggerIconClassName } from '../trigger';
import type { SelectOption } from '../types';
import { normalizeOptions } from '../utils';
import { CheckIndicator } from './CheckIndicator';
import type { MultiSelectProps } from './types';
import { useLocalValue } from './use-local-value';
import { useRovingFocus } from './use-roving-focus';

export const MultiSelect = ({
    id,
    label,
    name,
    showLabel = true,
    placeholder = 'Wybierz',
    options: optionsInput,
    value: initialValue = [],
    onValueChange,
    disabled,
    maxItemsDisplayed = 1,
    containerClassName,
    triggerClassName,
    ...props
}: MultiSelectProps) => {
    const uniqueId = useId();
    const triggerId = id ?? uniqueId;
    const contentId = `${uniqueId}-content`;

    const { open, value, setLocalValue, handleOpenChange } = useLocalValue(
        initialValue,
        onValueChange,
    );

    const options = useMemo(
        () => normalizeOptions(optionsInput),
        [optionsInput],
    );

    const toggleOption = useCallback(
        ({ value: option }: SelectOption) => {
            if (disabled || !onValueChange) return;

            setLocalValue((prev) =>
                prev.includes(option)
                    ? prev.filter((v) => v !== option)
                    : [...prev, option],
            );
        },
        [disabled, onValueChange, setLocalValue],
    );

    const { getContainerProps, getTriggerProps, getItemProps } = useRovingFocus(
        {
            items: options,
            open,
            onOpenChange: handleOpenChange,
            onSelect: toggleOption,
        },
    );

    const displayLabel = useMemo(() => {
        if (!value.length) return { head: placeholder, suffix: null };

        const selected = options.filter((o) => value.includes(o.value));
        if (selected.length === 0) return { head: placeholder, suffix: null };

        // When visible items overflow, display only 1 label + suffix
        const hasOverflow = selected.length > maxItemsDisplayed;
        const visibleCount = hasOverflow ? 1 : maxItemsDisplayed;

        const head = selected
            .slice(0, visibleCount)
            .map((s) => s.label)
            .join(', ');

        const remaining = selected.length - visibleCount;
        const suffix = remaining > 0 ? `i ${remaining} więcej` : null;
        return { head, suffix };
    }, [options, value, maxItemsDisplayed, placeholder]);

    return (
        <div className={cn('w-full space-y-2', containerClassName)}>
            <Label
                htmlFor={triggerId}
                className={cn('whitespace-nowrap', !showLabel && 'sr-only')}
                aria-invalid={props['aria-invalid']}
            >
                {label}
            </Label>

            {name
                ? value.map((item) => (
                      <input
                          key={item}
                          type="hidden"
                          name={name}
                          value={item}
                      />
                  ))
                : null}

            {/* Modal, so the list keeps the wheel: a modal dialog's scroll lock otherwise
                swallows it, because the list renders in a portal outside the dialog. */}
            <Popover modal open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger
                    id={triggerId}
                    role="combobox"
                    aria-haspopup="listbox"
                    data-placeholder={!value.length || undefined}
                    disabled={disabled}
                    className={selectTriggerClassName(
                        'default',
                        cn('group w-full', triggerClassName),
                    )}
                    {...getTriggerProps()}
                    {...props}
                >
                    <span className="flex min-w-0 flex-1">
                        <span className="truncate">{displayLabel.head}</span>
                        {displayLabel.suffix && (
                            <span className="shrink-0 whitespace-nowrap">
                                &nbsp;{displayLabel.suffix}
                            </span>
                        )}
                    </span>

                    <ChevronDownIcon
                        className={cn(
                            selectTriggerIconClassName('default'),
                            'group-data-[state=open]:rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </PopoverTrigger>

                <PopoverContent
                    id={contentId}
                    role="listbox"
                    align="start"
                    className={cn(
                        'flex w-80 flex-col overflow-auto overscroll-none',
                        'max-h-[calc(var(--radix-popover-content-available-height)-0.5rem)]',
                    )}
                    aria-label={label}
                    aria-multiselectable="true"
                    {...getContainerProps()}
                >
                    {options.map((option, index) => {
                        const checked = value.includes(option.value);
                        const optionId = `${uniqueId}-${option.value}`;

                        return (
                            <SelectOptionRow key={optionId}>
                                <button
                                    role="option"
                                    data-disabled={option.disabled || undefined}
                                    aria-selected={checked}
                                    onClick={() => toggleOption(option)}
                                    {...getItemProps(index)}
                                >
                                    <CheckIndicator
                                        checked={checked}
                                        disabled={option.disabled}
                                    />

                                    <span className="text-left">
                                        {option.label}
                                    </span>
                                </button>
                            </SelectOptionRow>
                        );
                    })}
                </PopoverContent>
            </Popover>
        </div>
    );
};
