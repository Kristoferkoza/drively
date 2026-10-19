'use client';

import { DetailItem, DetailList } from '@/components/detail-list';
import { Badge } from '@/components/ui/badge';

import { formatDateTime } from '@/lib/formatters/date';
import type {
    LessonEntryAmendment,
    LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/schemas/documentation-amendments';

import { LessonDocumentationAmendmentResolutionActions } from './LessonDocumentationAmendmentResolutionActions';
import { getAmendmentStatusVariant } from './lesson-documentation-amendment-fields';

export const LessonDocumentationAmendmentList = ({
    items,
    canResolve,
    pending,
    onApprove,
    onReject,
}: {
    items: LessonEntryAmendment[];
    canResolve: boolean;
    pending: boolean;
    onApprove: (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => void;
    onReject: (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => void;
}) => {
    if (items.length === 0) return null;

    return (
        <ol className="space-y-3">
            {items.map((item) => (
                <li
                    key={item.uuid}
                    className="bg-muted/20 rounded-md border p-3"
                >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                            <Badge
                                variant={getAmendmentStatusVariant(item.status)}
                            >
                                {item.statusLabel}
                            </Badge>
                            <p className="text-sm font-bold">
                                {item.fieldLabel}
                            </p>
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
                    <DetailList columns={2} className="mt-3">
                        <DetailItem
                            label="Nowa wartość"
                            className="bg-card rounded-md border px-3 py-2"
                            labelClassName="font-normal"
                            valueClassName="mt-1 text-sm font-bold break-words"
                        >
                            {item.newValue}
                        </DetailItem>
                        <DetailItem
                            label="Skrót poprzedniej wartości"
                            className="bg-card rounded-md border px-3 py-2"
                            labelClassName="font-normal"
                            valueClassName="mt-1 text-xs font-normal break-all"
                        >
                            {item.oldValueHash}
                        </DetailItem>
                    </DetailList>
                    <p className="text-muted-foreground mt-3 text-sm break-words">
                        {item.reason}
                    </p>
                    {item.resolutionNote && (
                        <p className="text-muted-foreground mt-2 text-xs break-words">
                            Notatka rozstrzygnięcia: {item.resolutionNote}
                        </p>
                    )}
                    {item.resolvedAt && (
                        <p className="text-muted-foreground mt-2 text-xs">
                            Rozpatrzono: {formatDateTime(item.resolvedAt)} przez{' '}
                            {item.resolvedByName || 'system'}.
                        </p>
                    )}
                    {canResolve && item.status === 'pending' && (
                        <div className="mt-3 border-t pt-3">
                            <LessonDocumentationAmendmentResolutionActions
                                pending={pending}
                                onApprove={(payload) =>
                                    onApprove(item.uuid, payload)
                                }
                                onReject={(payload) =>
                                    onReject(item.uuid, payload)
                                }
                            />
                        </div>
                    )}
                </li>
            ))}
        </ol>
    );
};
