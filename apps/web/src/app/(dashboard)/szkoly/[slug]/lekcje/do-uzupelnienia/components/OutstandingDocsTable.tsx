'use client';

import { useTransition } from 'react';

import { FileWarning } from 'lucide-react';
import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState } from '@/components/EmptyState';
import { EntityListContent } from '@/components/entity';
import { createNullableFilterSetter } from '@/components/entity/filters';
import { Pagination } from '@/components/pagination';
import { SingleSelect } from '@/components/select';
import { StaticTable } from '@/components/static-table';

import type { LessonDocumentationOutstandingItem } from '@/lib/lesson/documentation-schemas';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { getOutstandingDocsColumns } from './columns';

interface OutstandingDocsTableProps {
    schoolSlug: string;
    items: LessonDocumentationOutstandingItem[];
    totalCount: number;
    instructors: LessonSchedulingOptions['instructors'];
}

export const OutstandingDocsTable = ({
    schoolSlug,
    items,
    totalCount,
    instructors,
}: OutstandingDocsTableProps) => {
    const [pending, startTransition] = useTransition();

    const [{ instruktor }, setFilters] = useQueryStates(
        {
            instruktor: parseAsString,
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, limitUrlUpdates: debounce(200), startTransition },
    );

    const setInstructor = createNullableFilterSetter(setFilters, 'instruktor');

    const instructorOptions = instructors.map((i) => ({
        value: i.uuid,
        label: i.name,
    }));

    return (
        <div className="space-y-4" aria-busy={pending}>
            <SingleSelect
                label="Instruktor"
                showLabel={false}
                placeholder="Wszyscy instruktorzy"
                options={instructorOptions}
                value={instruktor ?? ''}
                onValueChange={setInstructor}
                containerClassName="w-full sm:w-64"
            />
            <EntityListContent pending={pending}>
                {items.length === 0 ? (
                    <EmptyState
                        icon={FileWarning}
                        title="Brak dokumentacji do uzupełnienia"
                        description="Wszystkie zakończone lekcje mają uzupełnioną dokumentację."
                    />
                ) : (
                    <StaticTable
                        data={items}
                        columns={getOutstandingDocsColumns({ schoolSlug })}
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
