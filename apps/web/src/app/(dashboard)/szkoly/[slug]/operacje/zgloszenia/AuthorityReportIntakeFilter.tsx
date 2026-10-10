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
        <div className="max-w-sm space-y-2">
            <Label htmlFor="authority-report-intake">Początek naboru</Label>
            <DatePicker
                id="authority-report-intake"
                aria-label="Początek naboru"
                value={filters.naborOd}
                onValueChange={(value) => {
                    void setFilters({ naborOd: value || null });
                }}
                placeholder="Wybierz dzień rozpoczęcia kursu"
            />
        </div>
    );
};
