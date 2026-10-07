'use client';

import { useTransition } from 'react';

import { debounce, parseAsString, useQueryStates } from 'nuqs';

import { SearchInput } from '@/components/inputs/SearchInput';
import { Label } from '@/components/ui/label';

export const TrainingRegisterSearch = () => {
    const [, startTransition] = useTransition();
    const [filters, setFilters] = useQueryStates(
        { szukaj: parseAsString.withDefault('') },
        { shallow: false, limitUrlUpdates: debounce(200), startTransition },
    );

    return (
        <div className="max-w-sm space-y-2">
            <Label htmlFor="training-register-search">Szukaj osoby</Label>
            <SearchInput
                id="training-register-search"
                value={filters.szukaj}
                placeholder="Imię lub nazwisko"
                onChange={(event) => {
                    void setFilters({ szukaj: event.target.value || null });
                }}
                onClear={() => {
                    void setFilters({ szukaj: null });
                }}
            />
        </div>
    );
};
