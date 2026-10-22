'use client';

import { useId, useMemo, useState } from 'react';

import { ChevronDownIcon } from 'lucide-react';

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { SelectLabel } from '../SelectLabel';
import { selectTriggerClassName, selectTriggerIconClassName } from '../trigger';
import { getClearOptionLabel, normalizeOptions } from '../utils';
import { SearchableOptionList } from './SearchableOptionList';
import type { SearchableOption } from './types';

/** Shares `SingleSelect`'s core props (label, options, value, the clear option, container and trigger classes); `labelClassName`, `required` and `name` are `SingleSelect`'s alone. */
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
    clearOptionText,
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
            ? [
                  {
                      value: '',
                      label: getClearOptionLabel(clearOptionText, placeholder),
                  },
                  ...normalized,
              ]
            : normalized;
    }, [optionsInput, showClearOption, clearOptionText, placeholder]);

    const selected = options.find(
        (option) => option.value === value && option.value !== '',
    );

    return (
        <div className={cn('grid w-full min-w-0 gap-2', containerClassName)}>
            <SelectLabel
                htmlFor={triggerId}
                label={label}
                showLabel={showLabel}
                invalid={ariaProps['aria-invalid']}
            />

            {/* Modal, so the list keeps the wheel: a modal dialog's scroll lock otherwise
                swallows it, because the list renders in a portal outside the dialog. */}
            <Popover modal open={open} onOpenChange={setOpen}>
                <PopoverTrigger
                    id={triggerId}
                    type="button"
                    role="combobox"
                    aria-haspopup="listbox"
                    disabled={disabled}
                    data-placeholder={!selected || undefined}
                    // A long value wraps rather than truncates: its end is often
                    // the part that matters (a course's overdue amount). One line
                    // still draws the shared 48 px box.
                    className={selectTriggerClassName(
                        'default',
                        cn(
                            'h-auto min-h-12 w-full min-w-0 py-2.5 text-left whitespace-normal',
                            triggerClassName,
                        ),
                    )}
                    {...ariaProps}
                >
                    <span className="min-w-0 break-words">
                        {selected?.label ?? placeholder}
                    </span>
                    <ChevronDownIcon
                        aria-hidden="true"
                        className={selectTriggerIconClassName('default')}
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
