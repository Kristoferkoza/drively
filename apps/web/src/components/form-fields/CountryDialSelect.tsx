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

// Only the trigger is its own, because it sits inside the input group and shows
// the bare code; the list, the search and the keyboard are the shared ones.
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
        // Modal, so the list keeps the wheel: a modal dialog's scroll lock otherwise swallows it,
        // because the list renders in a portal outside the dialog.
        <Popover modal open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                type="button"
                disabled={disabled}
                aria-label={`Kierunkowy kraju: ${country.name}`}
                className="focus-visible:focus-ring flex h-full items-center gap-1 px-4 font-bold disabled:cursor-not-allowed"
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
