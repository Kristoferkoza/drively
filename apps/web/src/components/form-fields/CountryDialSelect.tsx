'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { ChevronDownIcon, SearchIcon } from 'lucide-react';

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';
import { filterPhoneCountries, type PhoneCountry } from '@/lib/phone';

/**
 * Picks the dialling code for the phone field.
 *
 * A list of 248 countries needs a search box, and a search box means focus has
 * to stay in the input while the arrow keys walk the list, which is why this is
 * a combobox with `aria-activedescendant` rather than the roving focus the
 * multi-select uses (there, focus moves onto the option itself).
 */
export const CountryDialSelect = ({
    country,
    onSelect,
    disabled,
}: {
    country: PhoneCountry;
    onSelect: (country: PhoneCountry) => void;
    disabled?: boolean;
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const listRef = useRef<HTMLUListElement>(null);

    const uniqueId = useId();
    const listId = `${uniqueId}-list`;
    const optionId = (index: number) => `${uniqueId}-option-${index}`;

    const matches = useMemo(() => filterPhoneCountries(query), [query]);
    const active = matches.at(activeIndex);

    useEffect(() => {
        listRef.current
            ?.querySelector('[data-active="true"]')
            ?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, open]);

    const choose = (picked: PhoneCountry | undefined) => {
        if (!picked) return;

        onSelect(picked);
        setOpen(false);
        setQuery('');
    };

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

        if (event.key === 'Enter') {
            event.preventDefault();
            choose(active);
        }
    };

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (!next) setQuery('');
            }}
        >
            <PopoverTrigger
                type="button"
                disabled={disabled}
                aria-label={`Kierunkowy kraju: ${country.name}`}
                className={cn(
                    'flex h-full items-center gap-1 px-4 font-bold outline-none',
                    'focus-visible:bg-accent disabled:cursor-not-allowed',
                )}
            >
                +{country.dial}
                <ChevronDownIcon
                    aria-hidden="true"
                    className="text-muted-foreground size-4 shrink-0"
                />
            </PopoverTrigger>

            <PopoverContent
                align="start"
                className="w-80 max-w-[calc(100vw-2rem)] p-0"
            >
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
                        aria-label="Szukaj kraju lub kierunkowego"
                        placeholder="Szukaj kraju lub numeru"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            // Whatever was typed last decides the active row, so
                            // Enter cannot select a country the filter dropped.
                            setActiveIndex(0);
                        }}
                        onKeyDown={handleKeyDown}
                        className="h-12 w-full bg-transparent text-base outline-none"
                    />
                </div>

                {matches.length === 0 ? (
                    <p className="text-muted-foreground px-3 py-4 text-sm">
                        Nie znaleźliśmy takiego kraju.
                    </p>
                ) : (
                    <ul
                        ref={listRef}
                        id={listId}
                        role="listbox"
                        aria-label="Kraje"
                        className="max-h-64 overflow-y-auto overscroll-contain py-1"
                    >
                        {matches.map((match, index) => (
                            <li
                                key={match.code}
                                id={optionId(index)}
                                role="option"
                                aria-selected={match.code === country.code}
                                data-active={index === activeIndex}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => choose(match)}
                                className={cn(
                                    'mx-1 flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-sm',
                                    // The same recipe SelectItem uses: in dark
                                    // mode the accent fill is almost the popover
                                    // colour, so the ring is what shows the
                                    // keyboard cursor at all.
                                    'data-[active=true]:bg-accent data-[active=true]:text-accent-foreground data-[active=true]:ring-ring data-[active=true]:ring-2 data-[active=true]:ring-inset',
                                    match.code === country.code && 'font-bold',
                                )}
                            >
                                <span className="truncate">{match.name}</span>
                                <span className="text-muted-foreground shrink-0">
                                    +{match.dial}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </PopoverContent>
        </Popover>
    );
};
