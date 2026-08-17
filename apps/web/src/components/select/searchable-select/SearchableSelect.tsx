'use client';

import { useId, useMemo, useState } from 'react';

import { ChevronDownIcon } from 'lucide-react';

import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { normalizeOptions } from '../utils';
import { SearchableOptionList } from './SearchableOptionList';
import type { SearchableOption } from './types';

/**
 * Single choice from a list long enough that scrolling it is the wrong tool.
 * Looks like `SingleSelect` and takes the same props, so a field can move from
 * one to the other by changing the component name.
 */
export const SearchableSelect = ({
    id,
    label,
    showLabel = true,
    placeholder = 'Wybierz',
    options: optionsInput,
    value = '',
    onValueChange,
    disabled,
    searchPlaceholder,
    emptyText,
    clearOptionText = '-',
    showClearOption = true,
    containerClassName,
    triggerClassName,
    ...ariaProps
}: {
    id?: string;
    label: string;
    showLabel?: boolean;
    placeholder?: string;
    options: readonly SearchableOption[];
    value?: string;
    onValueChange?: (value: string) => void;
    disabled?: boolean;
    searchPlaceholder?: string;
    emptyText?: string;
    clearOptionText?: string;
    showClearOption?: boolean;
    containerClassName?: string;
    triggerClassName?: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
}) => {
    const [open, setOpen] = useState(false);

    const uniqueId = useId();
    const triggerId = id ?? uniqueId;

    const options = useMemo(() => {
        const normalized = normalizeOptions(optionsInput);

        // An empty value is the cleared state everywhere in this family, so the
        // reset row is just an option carrying it.
        return showClearOption
            ? [{ value: '', label: clearOptionText }, ...normalized]
            : normalized;
    }, [optionsInput, showClearOption, clearOptionText]);

    const selected = options.find(
        (option) => option.value === value && option.value !== '',
    );

    return (
        <div className={cn('grid w-full gap-2', containerClassName)}>
            <Label
                htmlFor={triggerId}
                className={cn('whitespace-nowrap', !showLabel && 'sr-only')}
                aria-invalid={ariaProps['aria-invalid']}
            >
                {label}
            </Label>

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger
                    id={triggerId}
                    type="button"
                    role="combobox"
                    aria-haspopup="listbox"
                    disabled={disabled}
                    data-placeholder={!selected || undefined}
                    className={cn(
                        'border-input dark:bg-input/30 flex h-12 w-full items-center justify-between gap-2 rounded-md border bg-white px-4 text-base',
                        'transition-[color,box-shadow] outline-none',
                        'focus-visible:border-ring focus-visible:focus-ring',
                        'data-placeholder:text-muted-foreground',
                        'aria-invalid:ring-destructive/20 aria-invalid:border-destructive',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        triggerClassName,
                    )}
                    {...ariaProps}
                >
                    <span className="truncate">
                        {selected?.label ?? placeholder}
                    </span>
                    <ChevronDownIcon
                        aria-hidden="true"
                        className="text-muted-foreground size-4 shrink-0"
                    />
                </PopoverTrigger>

                <PopoverContent
                    align="start"
                    className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] p-0"
                >
                    <SearchableOptionList
                        options={options}
                        selectedValue={value}
                        listLabel={label}
                        searchPlaceholder={searchPlaceholder}
                        emptyText={emptyText}
                        onSelect={(option) => {
                            onValueChange?.(option.value);
                            setOpen(false);
                        }}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};
