'use client';

import { useTransition } from 'react';

import { Inbox } from 'lucide-react';
import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { EntityListContent } from '@/components/entity';
import { createNullableFilterSetter } from '@/components/entity/filters';
import { Pagination } from '@/components/pagination';
import { SingleSelect } from '@/components/select';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

import {
    OPERATIONS_INBOX_PAGE_SIZE,
    OPERATIONS_INBOX_URGENT_FILTER_VALUE,
} from '../lib/operations-inbox-params';
import type {
    OperationsInboxItem,
    OperationsInboxResponse,
} from '../lib/schemas';
import {
    OPERATIONS_INBOX_BUCKET_LABELS,
    OPERATIONS_INBOX_BUCKET_MARKER_CLASSES,
    OPERATIONS_INBOX_BUCKET_ORDER,
    groupOperationsInboxItemsByBucket,
} from '../lib/schemas';
import { OperationsInboxRow } from './OperationsInboxRow';

interface OperationsInboxListProps {
    schoolSlug: string;
    items: OperationsInboxItem[];
    /** Size of the filtered list, for paging. */
    totalCount: number;
    /** Unfiltered counts; they label the time, kind and priority filters. */
    counts: OperationsInboxResponse['counts'];
    totalByBucket: OperationsInboxResponse['totalByBucket'];
}

export const OperationsInboxList = ({
    schoolSlug,
    items,
    totalCount,
    counts,
    totalByBucket,
}: OperationsInboxListProps) => {
    const [pending, startTransition] = useTransition();

    const [{ termin, rodzaj, priorytet }, setFilters] = useQueryStates(
        {
            termin: parseAsString,
            rodzaj: parseAsString,
            priorytet: parseAsString,
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    const setBucket = createNullableFilterSetter(setFilters, 'termin');
    const setEventType = createNullableFilterSetter(setFilters, 'rodzaj');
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

    // Only the kinds the inbox holds right now, named by the backend.
    const eventTypeOptions = counts.byType.map((entry) => ({
        value: entry.eventType.toLowerCase(),
        label: `${entry.label} (${entry.count})`,
    }));

    const priorityOptions = [
        {
            value: OPERATIONS_INBOX_URGENT_FILTER_VALUE,
            label: `Tylko pilne (${counts.urgent})`,
        },
    ];

    const groups = groupOperationsInboxItemsByBucket(items, totalByBucket);
    const filtered = Boolean(termin || rodzaj || priorytet);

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
                    label="Rodzaj sprawy"
                    showLabel={false}
                    placeholder="Każdy rodzaj"
                    options={eventTypeOptions}
                    value={rodzaj ?? ''}
                    onValueChange={setEventType}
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
                                ? 'Zmień termin, rodzaj lub priorytet, aby zobaczyć pozostałe sprawy.'
                                : 'Nic nie wymaga teraz reakcji biura.'
                        }
                    />
                ) : (
                    <div className="space-y-6">
                        {groups.map((group) => (
                            <div key={group.bucket} className="space-y-3">
                                {/* Bucket head: square marker, name and count.
                                    Red is reserved for a genuinely missed
                                    deadline (design mockup 03-skrzynka). */}
                                <div className="flex items-center gap-2">
                                    <span
                                        className={cn(
                                            'size-2.5 shrink-0 rounded-[2px]',
                                            safeGet(
                                                OPERATIONS_INBOX_BUCKET_MARKER_CLASSES,
                                                group.bucket,
                                            ) ?? 'bg-muted-foreground',
                                        )}
                                        aria-hidden="true"
                                    />
                                    <Heading
                                        level={3}
                                        size="sm"
                                        className={cn(
                                            group.bucket === 'OVERDUE' &&
                                                'text-danger-text',
                                        )}
                                    >
                                        {group.label}
                                    </Heading>
                                    <span className="text-muted-foreground text-sm tabular-nums">
                                        ({group.count})
                                    </span>
                                </div>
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
                    defaultPageSize={OPERATIONS_INBOX_PAGE_SIZE}
                />
            </EntityListContent>
        </div>
    );
};
