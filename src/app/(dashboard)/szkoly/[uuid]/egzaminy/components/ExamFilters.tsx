'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { EntityFiltersCard } from '@/components/entity';
import { Input } from '@/components/ui/input';
import {
    courseExamKindOptions,
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';

const selectClassName =
    'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

interface ExamFiltersProps {
    startTransition: TransitionStartFunction;
}

export const ExamFilters = ({ startTransition }: ExamFiltersProps) => {
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            rodzaj: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
            offset: parseAsString.withDefault('0'),
        },
        { shallow: false, startTransition },
    );

    const updateSearch = (value: string) => {
        void setFilters({ szukaj: value, offset: '0' });
    };

    const updateCategory = (value: string) => {
        void setFilters({ kategoria: value, offset: '0' });
    };

    const updateKind = (value: string) => {
        void setFilters({ rodzaj: value, offset: '0' });
    };

    const updateType = (value: string) => {
        void setFilters({ typ: value, offset: '0' });
    };

    const updateStatus = (value: string) => {
        void setFilters({ status: value, offset: '0' });
    };

    const updateDateFrom = (value: string) => {
        void setFilters({ od: value, offset: '0' });
    };

    const updateDateTo = (value: string) => {
        void setFilters({ do: value, offset: '0' });
    };

    return (
        <EntityFiltersCard contentClassName="grid gap-2 lg:grid-cols-[1.5fr_repeat(6,minmax(0,1fr))]">
            <Input
                value={filters.szukaj}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Szukaj kursanta"
                aria-label="Szukaj kursanta"
            />
            <Input
                value={filters.kategoria}
                onChange={(event) => updateCategory(event.target.value)}
                placeholder="Kat."
                aria-label="Kategoria"
            />
            <select
                value={filters.rodzaj}
                onChange={(event) => updateKind(event.target.value)}
                className={selectClassName}
                aria-label="Rodzaj egzaminu"
            >
                <option value="">Rodzaj</option>
                {courseExamKindOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <select
                value={filters.typ}
                onChange={(event) => updateType(event.target.value)}
                className={selectClassName}
                aria-label="Typ egzaminu"
            >
                <option value="">Typ</option>
                {courseExamTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <select
                value={filters.status}
                onChange={(event) => updateStatus(event.target.value)}
                className={selectClassName}
                aria-label="Status egzaminu"
            >
                <option value="">Status</option>
                {courseExamStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <Input
                value={filters.od}
                onChange={(event) => updateDateFrom(event.target.value)}
                type="date"
                aria-label="Egzaminy od"
            />
            <Input
                value={filters.do}
                onChange={(event) => updateDateTo(event.target.value)}
                type="date"
                aria-label="Egzaminy do"
            />
        </EntityFiltersCard>
    );
};
