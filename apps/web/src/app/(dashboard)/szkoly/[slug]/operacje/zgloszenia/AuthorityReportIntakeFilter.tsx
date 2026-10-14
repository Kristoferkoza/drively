'use client';

import { useTransition } from 'react';

import { useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import { Label } from '@/components/ui/label';

import { authorityReportParsers } from './lib/searchParams';

export const AuthorityReportIntakeFilter = () => {
    const [, startTransition] = useTransition();
    const [filters, setFilters] = useQueryStates(authorityReportParsers, {
        shallow: false,
        startTransition,
    });

    return (
        <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <div className="space-y-2">
                <Label htmlFor="authority-report-intake">Początek naboru</Label>
                <DatePicker
                    id="authority-report-intake"
                    aria-label="Początek naboru"
                    value={filters.naborOd}
                    onValueChange={(value) => {
                        // An end before the new start would make the report fall back to one day silently.
                        void setFilters({
                            naborOd: value || null,
                            naborDo:
                                value && filters.naborDo >= value
                                    ? filters.naborDo
                                    : null,
                        });
                    }}
                    placeholder="Wybierz dzień rozpoczęcia kursu"
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="authority-report-intake-end">Do dnia</Label>
                <DatePicker
                    id="authority-report-intake-end"
                    aria-label="Do dnia"
                    value={filters.naborDo}
                    disabled={!filters.naborOd}
                    onValueChange={(value) => {
                        void setFilters({ naborDo: value || null });
                    }}
                    placeholder="Ten sam dzień co początek"
                />
            </div>
        </div>
    );
};
