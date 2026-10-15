'use client';

import { useTransition } from 'react';

import { useQueryStates } from 'nuqs';

import { SingleSelect } from '@/components/select';

import { authorityReportParsers } from './lib/searchParams';

interface AuthorityAnnualYearSelectProps {
    year: number;
    availableYears: number[];
}

export const AuthorityAnnualYearSelect = ({
    year,
    availableYears,
}: AuthorityAnnualYearSelectProps) => {
    const [, startTransition] = useTransition();
    const [, setFilters] = useQueryStates(authorityReportParsers, {
        shallow: false,
        startTransition,
    });

    return (
        <SingleSelect
            label="Rok sprawozdania"
            // A year typed into the address is still the one on screen, so it stays selectable.
            options={[...new Set([...availableYears, year])]
                .sort((a, b) => b - a)
                .map(String)}
            value={String(year)}
            showClearOption={false}
            onValueChange={(value) => void setFilters({ rok: value || null })}
            containerClassName="max-w-48"
        />
    );
};
