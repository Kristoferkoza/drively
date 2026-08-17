'use client';

import { useEffect, useId, useMemo, useState } from 'react';

import { SearchIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import { filterSearchableOptions } from './filter';
import type { SearchableOption } from './types';

/**
 * A search box over a listbox, for a list too long to walk with type-ahead.
 *
 * Focus stays in the input while the arrow keys move the cursor, which is what
 * `aria-activedescendant` is for. That is why this does not reuse the
 * multi-select's `useRovingFocus`, where focus moves onto the option itself and
 * would take the keyboard away from the search box.
 *
 * Only the list lives here. The trigger belongs to whoever opens it, because a
 * full-width field and a dialling code tucked into an input group look nothing
 * alike.
 */
export const SearchableOptionList = <T extends SearchableOption>({
    options,
    selectedValue,
    onSelect,
    listLabel,
    searchPlaceholder = 'Szukaj',
    emptyText = 'Brak wyników.',
}: {
    options: readonly T[];
    selectedValue?: string;
    onSelect: (option: T) => void;
    listLabel: string;
    searchPlaceholder?: string;
    emptyText?: string;
}) => {
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    const uniqueId = useId();
    const listId = `${uniqueId}-list`;
    const optionId = (index: number) => `${uniqueId}-option-${index}`;

    const matches = useMemo(
        () => filterSearchableOptions(options, query),
        [options, query],
    );
    const active = matches.at(activeIndex);

    useEffect(() => {
        document
            .getElementById(listId)
            ?.querySelector('[data-active="true"]')
            ?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, listId]);

    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setActiveIndex((current) =>
                Math.min(Math.max(current + step, 0), matches.length - 1),
            );
            return;
        }

        if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            setActiveIndex(event.key === 'Home' ? 0 : matches.length - 1);
            return;
        }

        if (event.key === 'Enter' && active) {
            event.preventDefault();
            onSelect(active);
        }
    };

    return (
        <>
            <div className="border-input flex items-center gap-2 border-b px-3">
                <SearchIcon
                    aria-hidden="true"
                    className="text-muted-foreground size-4 shrink-0"
                />
                <input
                    // The popover exists to be typed into, and it only opens
                    // because somebody asked for it.
                    autoFocus
                    type="text"
                    role="combobox"
                    aria-expanded
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={
                        active ? optionId(activeIndex) : undefined
                    }
                    aria-label={searchPlaceholder}
                    placeholder={searchPlaceholder}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        // Whatever was typed last decides the active row, so
                        // Enter cannot select an option the filter dropped.
                        setActiveIndex(0);
                    }}
                    onKeyDown={handleKeyDown}
                    className="h-12 w-full bg-transparent text-base outline-none"
                />
            </div>

            {matches.length === 0 ? (
                <p className="text-muted-foreground px-3 py-4 text-sm">
                    {emptyText}
                </p>
            ) : (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label={listLabel}
                    className="max-h-64 overflow-y-auto overscroll-contain py-1"
                >
                    {matches.map((option, index) => (
                        <li
                            key={option.value}
                            id={optionId(index)}
                            role="option"
                            aria-selected={option.value === selectedValue}
                            aria-disabled={option.disabled}
                            data-active={index === activeIndex}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => !option.disabled && onSelect(option)}
                            className={cn(
                                'mx-1 flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-sm',
                                // The same recipe SelectItem uses: in dark mode
                                // the accent fill sits within half a Lab
                                // lightness step of the popover, so the ring is
                                // what shows the keyboard cursor at all.
                                'data-[active=true]:bg-accent data-[active=true]:text-accent-foreground data-[active=true]:ring-ring data-[active=true]:ring-2 data-[active=true]:ring-inset',
                                option.value === selectedValue && 'font-bold',
                                option.disabled &&
                                    'text-muted-foreground pointer-events-none',
                            )}
                        >
                            <span className="truncate">{option.label}</span>
                            {option.hint && (
                                <span className="text-muted-foreground shrink-0">
                                    {option.hint}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
};
