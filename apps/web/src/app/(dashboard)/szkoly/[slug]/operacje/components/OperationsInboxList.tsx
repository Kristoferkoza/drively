'use client';

import { useTransition } from 'react';

import { Inbox } from 'lucide-react';
import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { EntityListContent } from '@/components/entity';
import { createNullableFilterSetter } from '@/components/entity/filters';
import { Pagination } from '@/components/pagination';
import { SingleSelect } from '@/components/select';

import { safeGet } from '@/utils/safeGet';

import { OPERATIONS_INBOX_URGENT_FILTER_VALUE } from '../lib/operationsInboxParams';
import type {
    OperationsInboxItem,
    OperationsInboxResponse,
} from '../lib/operationsInboxSchemas';
import {
    OPERATIONS_INBOX_BUCKET_LABELS,
    OPERATIONS_INBOX_BUCKET_ORDER,
    groupOperationsInboxItemsByBucket,
} from '../lib/operationsInboxSchemas';
import { OperationsInboxRow } from './OperationsInboxRow';

interface OperationsInboxListProps {
    schoolSlug: string;
    items: OperationsInboxItem[];
    /** Size of the filtered list, for paging. */
    totalCount: number;
    /** Unfiltered counts; they label the time and priority filters. */
    counts: OperationsInboxResponse['counts'];
}

export const OperationsInboxList = ({
    schoolSlug,
    items,
    totalCount,
    counts,
}: OperationsInboxListProps) => {
    const [pending, startTransition] = useTransition();

    const [{ termin, priorytet }, setFilters] = useQueryStates(
        {
            termin: parseAsString,
            priorytet: parseAsString,
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    const setBucket = createNullableFilterSetter(setFilters, 'termin');
    const setPriority = createNullableFilterSetter(setFilters, 'priorytet');

    const bucketOptions = OPERATIONS_INBOX_BUCKET_ORDER.map((bucket) => {
        const count =
            counts.byBucket.find((entry) => entry.bucket === bucket)?.count ??
            0;
        return {
            value: bucket.toLowerCase(),
            label: `${safeGet(OPERATIONS_INBOX_BUCKET_LABELS, bucket) ?? bucket} (${count})`,
        };
    });

    const priorityOptions = [
        {
            value: OPERATIONS_INBOX_URGENT_FILTER_VALUE,
            label: `Tylko pilne (${counts.urgent})`,
        },
    ];

    const groups = groupOperationsInboxItemsByBucket(items);
    const filtered = Boolean(termin || priorytet);

    return (
        <div className="space-y-4" aria-busy={pending}>
            <div className="flex flex-col gap-3 sm:flex-row">
                <SingleSelect
                    label="Termin"
                    showLabel={false}
                    placeholder="Każdy termin"
                    options={bucketOptions}
                    value={termin ?? ''}
                    onValueChange={setBucket}
                    containerClassName="w-full sm:w-64"
                />
                <SingleSelect
                    label="Priorytet"
                    showLabel={false}
                    placeholder="Każdy priorytet"
                    options={priorityOptions}
                    value={priorytet ?? ''}
                    onValueChange={setPriority}
                    containerClassName="w-full sm:w-64"
                />
            </div>

            <EntityListContent pending={pending}>
                {items.length === 0 ? (
                    <EmptyState
                        icon={Inbox}
                        title={
                            filtered
                                ? 'Brak spraw dla wybranych filtrów'
                                : 'Brak spraw operacyjnych'
                        }
                        description={
                            filtered
                                ? 'Zmień termin lub priorytet, aby zobaczyć pozostałe sprawy.'
                                : 'Nic nie wymaga teraz reakcji biura.'
                        }
                    />
                ) : (
                    <div className="space-y-6">
                        {groups.map((group) => (
                            <div key={group.bucket} className="space-y-3">
                                <SectionHeader
                                    headingTag="h3"
                                    label={`${group.label} (${group.items.length})`}
                                />
                                {group.items.map((item) => (
                                    <OperationsInboxRow
                                        key={item.id}
                                        item={item}
                                        schoolSlug={schoolSlug}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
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
