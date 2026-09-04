'use client';

import { useTransition } from 'react';

import { useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { documentExportParsers } from '../lib/searchParams';

export const DocumentExportFilters = () => {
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

            <div className="flex items-center gap-3">
                <Switch
                    id="document-export-ready-only"
                    checked={filters.tylkoGotowe === '1'}
                    onCheckedChange={(checked) => {
                        void setFilters({
                            tylkoGotowe: checked ? '1' : null,
                            pelny: null,
                        });
                    }}
                />
                {/* Hand-assembled rather than through SwitchFormField, so it
                    does not inherit that component's touch height and needs it
                    spelled out: the switch is 32x18 and the label is what a
                    thumb actually lands on. */}
                <Label
                    htmlFor="document-export-ready-only"
                    className="max-sm:min-h-11"
                >
                    Tylko z wydanym zaświadczeniem
                </Label>
            </div>

            <Button
                type="button"
                disabled={pending || filters.pelny === '1'}
                onClick={() => {
                    void setFilters({ pelny: '1' });
                }}
            >
                Pokaż pełną listę
            </Button>
        </div>
    );
};
