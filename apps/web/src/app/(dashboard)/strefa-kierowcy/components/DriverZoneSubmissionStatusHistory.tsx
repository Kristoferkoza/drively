import { Heading } from '@/components/Heading';

import { formatDateTime } from '@/lib/formatters/date';

import type { DriverZoneSubmissionStatusHistory as DriverZoneSubmissionStatusHistoryItem } from '../lib/schemas';

interface DriverZoneSubmissionStatusHistoryProps {
    items: DriverZoneSubmissionStatusHistoryItem[];
}

const getStatusChangeLabel = (item: DriverZoneSubmissionStatusHistoryItem) => {
    if (!item.oldStatusLabel) return item.newStatusLabel;

    return `${item.oldStatusLabel} → ${item.newStatusLabel}`;
};

export const DriverZoneSubmissionStatusHistory = ({
    items,
}: DriverZoneSubmissionStatusHistoryProps) => {
    if (items.length === 0) return null;

    return (
        <section className="rounded-md border p-4">
            <div className="space-y-1">
                <Heading level={3}>Historia statusu</Heading>
                <p className="text-muted-foreground text-sm">
                    Najważniejsze decyzje i zmiany widoczne dla autora oraz
                    moderacji.
                </p>
            </div>

            <ol className="mt-4 space-y-3">
                {items.map((item, index) => (
                    <li
                        key={`${item.newStatus}-${item.createdAt.toISOString()}-${index}`}
                        className="border-l pl-4"
                    >
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm font-bold">
                                {getStatusChangeLabel(item)}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                {formatDateTime(item.createdAt)}
                            </p>
                        </div>

                        {(item.actorName || item.rejectionReasonLabel) && (
                            <p className="text-muted-foreground mt-1 text-xs">
                                {item.actorName && `Osoba: ${item.actorName}`}
                                {item.actorName &&
                                    item.rejectionReasonLabel &&
                                    ' · '}
                                {item.rejectionReasonLabel &&
                                    `Powód: ${item.rejectionReasonLabel}`}
                            </p>
                        )}

                        {item.note && (
                            <p className="text-muted-foreground mt-2 text-sm">
                                {item.note}
                            </p>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
};
