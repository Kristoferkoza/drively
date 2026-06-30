'use client';

import { Badge } from '@/components/ui/badge';

import { formatDateTime } from '@/lib/formatters/date';
import type { LessonEntryAmendment } from '@/lib/lesson/documentation-schemas';

import { getAmendmentStatusVariant } from './lesson-documentation-amendment-fields';

export const LessonDocumentationAmendmentList = ({
    items,
}: {
    items: LessonEntryAmendment[];
}) => {
    if (items.length === 0) return null;

    return (
        <ol className="space-y-3">
            {items.map((item) => (
                <li key={item.uuid} className="rounded-md border bg-muted/20 p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                            <Badge variant={getAmendmentStatusVariant(item.status)}>
                                {item.statusLabel}
                            </Badge>
                            <p className="text-sm font-bold">{item.fieldLabel}</p>
                            <p className="text-muted-foreground text-xs">
                                Zgłosił: {item.requestedByName || 'System'}
                            </p>
                        </div>
                        <time
                            className="text-muted-foreground text-xs"
                            dateTime={item.createdAt.toISOString()}
                        >
                            {formatDateTime(item.createdAt)}
                        </time>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-md border bg-card px-3 py-2">
                            <dt className="text-muted-foreground text-xs font-normal">
                                Nowa wartość
                            </dt>
                            <dd className="mt-1 text-sm font-bold break-words">
                                {item.newValue}
                            </dd>
                        </div>
                        <div className="rounded-md border bg-card px-3 py-2">
                            <dt className="text-muted-foreground text-xs font-normal">
                                Hash starej wartości
                            </dt>
                            <dd className="mt-1 text-xs font-normal break-all">
                                {item.oldValueHash}
                            </dd>
                        </div>
                    </div>
                    <p className="text-muted-foreground mt-3 text-sm break-words">
                        {item.reason}
                    </p>
                    {item.resolvedAt ? (
                        <p className="text-muted-foreground mt-2 text-xs">
                            Rozpatrzono: {formatDateTime(item.resolvedAt)} przez{' '}
                            {item.resolvedByName || 'system'}.
                        </p>
                    ) : null}
                </li>
            ))}
        </ol>
    );
};
