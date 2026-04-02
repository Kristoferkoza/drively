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

import type { SelectOption, SelectOptionInput } from '../types';
import { normalizeOptions } from '../utils';
import { CheckIndicator } from './CheckIndicator';
import { useLocalValue } from './useLocalValue';
import { useRovingFocus } from './useRovingFocus';

type TriggerProps = Omit<
    React.ComponentPropsWithRef<'button'>,
    'value' | 'onChange'
>;

interface MultiSelectProps extends TriggerProps {
    label: string;
    /** Visually show the label (defaults to true) */
    showLabel?: boolean;
    placeholder?: string;
    options: readonly SelectOptionInput[];
    value?: string[];
    /** Called once when the popover closes with a changed selection, not on each toggle */
    onValueChange?: (value: string[]) => void;
    /** Maximum number of items to display in the trigger (defaults to 1) */
    maxItemsDisplayed?: number;
    containerClassName?: string;
    triggerClassName?: string;
}

export const MultiSelect = ({
    id,
    label,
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
            open: open,
            onOpenChange: handleOpenChange,
            onSelect: toggleOption,
        },
    );

    const displayLabel = useMemo(() => {
        if (!value.length) return { head: placeholder, suffix: null };

        const selected = options.filter((o) => value.includes(o.value));
        if (selected.length === 0) return { head: placeholder, suffix: null };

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

            <Popover open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger
                    id={triggerId}
                    role="combobox"
                    aria-haspopup="listbox"
                    data-placeholder={!value.length || undefined}
                    disabled={disabled}
                    className={cn(
                        'group bg-background border-input flex w-full items-center justify-between gap-2 rounded-md border px-4 py-3',
                        'focus:border-ring focus:outline-none',
                        'disabled:data-placeholder:text-muted-foreground disabled:border-muted-foreground disabled:cursor-not-allowed',
                        'aria-invalid:border-destructive',
                        'data-placeholder:text-gray-450',
                        triggerClassName,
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
                        className="group-disabled:text-muted-foreground text-gray-450 size-6 shrink-0 group-data-[state=open]:rotate-180"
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
                            <button
                                key={optionId}
                                role="option"
                                className={cn(
                                    'flex items-center gap-2 rounded-sm px-4 py-3 text-gray-950 select-none',
                                    'focus:bg-accent hover:bg-accent focus:outline-none',
                                    'data-disabled:text-muted-foreground data-disabled:pointer-events-none',
                                )}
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
                        );
                    })}
                </PopoverContent>
            </Popover>
        </div>
    );
};
