'use client';

import { useTransition } from 'react';

import { useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import { documentExportParsers } from '../lib/searchParams';

// A select rather than a switch: this is a filter, and every other filter bar
// in the panel is a labelled select. It also names the off state, which the
// switch left the reader to guess.
const scopeOptions: SelectOption[] = [
    { label: 'Wszystkie zamknięte kursy', value: 'wszystkie' },
    { label: 'Tylko z wydanym zaświadczeniem', value: 'zaswiadczenie' },
];

export const DocumentExportFilters = ({
    canShowFullList,
}: {
    /** False once the list is full or has no documents to list: the button would change nothing. */
    canShowFullList: boolean;
}) => {
    const [pending, startTransition] = useTransition();
    const [filters, setFilters] = useQueryStates(documentExportParsers, {
        shallow: false,
        startTransition,
    });

    const setDateRange = (value: { from?: string; to?: string } | null) => {
        // Changing the selection invalidates a full list built for the old one,
        // so the page falls back to the count and asks again.
        void setFilters({
            od: value?.from || null,
            do: value?.to || null,
            pelny: null,
        });
    };

    return (
        <div className="bg-card flex flex-col gap-4 rounded-lg border p-4 md:flex-row md:items-end">
            <div className="flex-1 space-y-2">
                <Label htmlFor="document-export-range">
                    Zamknięte w okresie
                </Label>
                <DatePicker
                    id="document-export-range"
                    mode="range"
                    value={{ from: filters.od, to: filters.do }}
                    onValueChange={setDateRange}
                    placeholder="Wybierz zakres dat"
                />
            </div>

            <SingleSelect
                id="document-export-scope"
                label="Zakres zestawienia"
                placeholder="Wybierz zakres"
                options={scopeOptions}
                showClearOption={false}
                value={
                    filters.tylkoGotowe === '1' ? 'zaswiadczenie' : 'wszystkie'
                }
                onValueChange={(value) => {
                    void setFilters({
                        tylkoGotowe: value === 'zaswiadczenie' ? '1' : null,
                        pelny: null,
                    });
                }}
                // Wide enough for the longer option; at w-72 it truncated to
                // "Tylko z wydanym zaswiadcze...".
                containerClassName="md:w-80"
            />

            {canShowFullList && (
                <Button
                    type="button"
                    variant="outline"
                    className="whitespace-nowrap"
                    disabled={pending}
                    onClick={() => {
                        void setFilters({ pelny: '1' });
                    }}
                >
                    Pokaż pełną listę
                </Button>
            )}
        </div>
    );
};
