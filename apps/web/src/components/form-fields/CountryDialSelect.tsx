'use client';

import { useMemo, useState } from 'react';

import { ChevronDownIcon } from 'lucide-react';

import { SearchableOptionList } from '@/components/select/searchable-select';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { PHONE_COUNTRIES, type PhoneCountry } from '@/lib/phone';

/**
 * Picks the dialling code for the phone field.
 *
 * Only the trigger is its own: it sits inside the field's input group and shows
 * the bare code, so it cannot be `SearchableSelect`. The list, the search box and
 * the keyboard are the shared ones.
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

    const options = useMemo(
        () =>
            PHONE_COUNTRIES.map((candidate) => ({
                value: candidate.code,
                label: candidate.name,
                hint: `+${candidate.dial}`,
            })),
        [],
    );

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                type="button"
                disabled={disabled}
                aria-label={`Kierunkowy kraju: ${country.name}`}
                className="focus-visible:bg-accent flex h-full items-center gap-1 px-4 font-bold outline-none disabled:cursor-not-allowed"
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
                <SearchableOptionList
                    options={options}
                    selectedValue={country.code}
                    listLabel="Kraje"
                    searchPlaceholder="Szukaj kraju lub numeru"
                    emptyText="Nie znaleźliśmy takiego kraju."
                    onSelect={(option) => {
                        const picked = PHONE_COUNTRIES.find(
                            (candidate) => candidate.code === option.value,
                        );

                        if (picked) onSelect(picked);
                        setOpen(false);
                    }}
                />
            </PopoverContent>
        </Popover>
    );
};
