'use client';

import { useTransition } from 'react';

import { FileWarning } from 'lucide-react';
import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState } from '@/components/EmptyState';
import { EntityListContent } from '@/components/entity';
import { createNullableFilterSetter } from '@/components/entity/filters';
import { Pagination } from '@/components/pagination';
import { SearchableSelect, SingleSelect } from '@/components/select';
import { StaticTable } from '@/components/static-table';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { LessonDocumentationOutstandingItem } from '@/lib/lesson/schemas/documentation';

import { useLessonReturnHref } from '../../lib/use-lesson-return-href';
import { dueLevelLabel } from '../lib/due-level-label';
import { getOutstandingDocsColumns } from './columns';

interface OutstandingDocsTableProps {
    schoolSlug: string;
    items: LessonDocumentationOutstandingItem[];
    totalCount: number;
    instructors: LessonSchedulingOptions['instructors'];
    canViewHistory: boolean;
}

export const OutstandingDocsTable = ({
    schoolSlug,
    items,
    totalCount,
    instructors,
    canViewHistory,
}: OutstandingDocsTableProps) => {
    const [pending, startTransition] = useTransition();
    const returnHref = useLessonReturnHref();

    const [{ instruktor, stan }, setFilters] = useQueryStates(
        {
            instruktor: parseAsString,
            stan: parseAsString,
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, limitUrlUpdates: debounce(200), startTransition },
    );

    const setInstructor = createNullableFilterSetter(setFilters, 'instruktor');
    const setDueLevel = createNullableFilterSetter(setFilters, 'stan');

    const instructorOptions = instructors.map((i) => ({
        value: i.uuid,
        label: i.name,
    }));

    // Documentation center (s2): backlog-state filter, using the
    // same labels as the badge in the table (dueLevelLabel).
    const dueLevelOptions = [
        {
            value: 'instructor_overdue',
            label: dueLevelLabel('instructor_overdue'),
        },
        {
            value: 'manager_escalation',
            label: dueLevelLabel('manager_escalation'),
        },
    ];

    return (
        <div className="space-y-4" aria-busy={pending}>
            <div className="flex flex-col gap-3 sm:flex-row">
                {/* An instructor sees only themselves: one name is no filter. */}
                {instructorOptions.length > 1 && (
                    <SearchableSelect
                        label="Instruktor"
                        showLabel={false}
                        placeholder="Wszyscy instruktorzy"
                        options={instructorOptions}
                        searchPlaceholder="Szukaj instruktora"
                        emptyText="Nie znaleźliśmy takiego instruktora."
                        value={instruktor ?? ''}
                        onValueChange={setInstructor}
                        containerClassName="w-full sm:w-64"
                    />
                )}
                <SingleSelect
                    label="Stan zaległości"
                    showLabel={false}
                    placeholder="Każdy stan"
                    options={dueLevelOptions}
                    value={stan ?? ''}
                    onValueChange={setDueLevel}
                    containerClassName="w-full sm:w-64"
                />
            </div>
            <EntityListContent pending={pending}>
                {items.length === 0 ? (
                    <EmptyState
                        icon={FileWarning}
                        title={
                            instruktor || stan
                                ? 'Brak pasujących wpisów'
                                : 'Brak dokumentacji do uzupełnienia'
                        }
                        description={
                            instruktor || stan
                                ? 'Żaden wpis nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć całą listę.'
                                : 'Wszystkie zakończone lekcje mają uzupełnioną dokumentację.'
                        }
                    />
                ) : (
                    <StaticTable
                        data={items}
                        columns={getOutstandingDocsColumns({
                            schoolSlug,
                            returnHref,
                            canViewHistory,
                        })}
                        getRowKey={(item) => item.lessonUuid}
                    />
                )}
                <Pagination
                    totalItems={totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
