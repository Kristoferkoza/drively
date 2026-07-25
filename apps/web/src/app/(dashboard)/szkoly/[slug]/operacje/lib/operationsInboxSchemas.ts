import { z } from 'zod';

import { schoolRoutes } from '@/lib/routes';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { safeGet } from '@/utils/safeGet';

const operationsInboxPersonSchema = z.object({
    uuid: z.string(),
    name: z.string(),
});

const operationsInboxOwnerSchema = z.object({
    membershipUuid: z.string(),
    name: z.string(),
});

export const operationsInboxItemSchema = z.object({
    id: z.string(),
    eventType: z.string(),
    bucket: z.string(),
    urgent: z.boolean(),
    dueAt: dateTimeSchema.nullable(),
    // The backend intentionally returns state_since=None for
    // VEHICLE_DOCUMENT_EXPIRING (a vehicle document has no "state exists
    // since" date) - apps/backend/apps/schools/selectors/operations_inbox.py.
    stateSince: dateTimeSchema.nullable(),
    title: z.string(),
    subjectType: z.string(),
    subjectUuid: z.string(),
    student: operationsInboxPersonSchema.nullable(),
    instructor: operationsInboxPersonSchema.nullable(),
    owner: operationsInboxOwnerSchema.nullable(),
});

export const operationsInboxResponseSchema = z.object({
    items: z.array(operationsInboxItemSchema),
    // counts are computed before the filters (they label the filter controls),
    // totalCount after them (the size of the paged list) — L26-OPS-02.
    // They are a list rather than a dictionary: the client camel-cases every
    // response key, so a dictionary keyed by `OVERDUE` would arrive as
    // `overdue` and every lookup by the enum value would silently read zero.
    counts: z.object({
        byBucket: z.array(z.object({ bucket: z.string(), count: z.number() })),
        byType: z.array(z.object({ eventType: z.string(), count: z.number() })),
        urgent: z.number(),
        total: z.number(),
    }),
    totalCount: z.number(),
});

export const rawOperationsInboxItemSchema = createRawSchema(
    operationsInboxItemSchema,
);
export const rawOperationsInboxResponseSchema = createRawSchema(
    operationsInboxResponseSchema,
);

export type OperationsInboxItem = z.infer<typeof operationsInboxItemSchema>;
export type OperationsInboxResponse = z.infer<
    typeof operationsInboxResponseSchema
>;

export const OPERATIONS_INBOX_EVENT_TYPE_LABELS: Record<string, string> = {
    LESSON_DOCUMENTATION_MISSING: 'Brak dokumentacji jazdy',
    LESSON_SIGNATURE_MISSING: 'Brak podpisu na wpisie',
    INSTRUCTOR_PROPOSAL_PENDING: 'Propozycja instruktora do decyzji',
    LESSON_REQUIRES_SETTLEMENT: 'Jazda do rozliczenia',
    EXAM_UPCOMING: 'Zbliżający się egzamin',
    VEHICLE_DOCUMENT_EXPIRING: 'Wygasający dokument pojazdu',
};

const FALLBACK_EVENT_TYPE_LABEL = 'Sprawa operacyjna';

export const getOperationsInboxEventTypeLabel = (eventType: string): string =>
    safeGet(OPERATIONS_INBOX_EVENT_TYPE_LABELS, eventType) ??
    (eventType || FALLBACK_EVENT_TYPE_LABEL);

// L26-OPS-01 s4: każda sprawa prowadzi do właściwego kontekstu pracy.
// Wpisy dokumentacyjne lądują w centrum dokumentacji (uuid podmiotu to wpis
// oficjalny, nie lekcja — pojedynczy dialog nie ma jak się otworzyć), reszta
// w swoich zakładkach; typ nieznany = brak linku, nie zgadujemy trasy.
export const getOperationsInboxItemHref = (
    item: Pick<OperationsInboxItem, 'eventType'>,
    schoolSlug: string,
): string | null => {
    switch (item.eventType) {
        case 'LESSON_DOCUMENTATION_MISSING':
        case 'LESSON_SIGNATURE_MISSING':
            return schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'do-uzupelnienia',
            });
        case 'LESSON_REQUIRES_SETTLEMENT':
            return schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            });
        case 'INSTRUCTOR_PROPOSAL_PENDING':
            return schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'propozycje',
            });
        case 'EXAM_UPCOMING':
            return schoolRoutes.students.format({ schoolSlug });
        case 'VEHICLE_DOCUMENT_EXPIRING':
            return schoolRoutes.vehicles.format({ schoolSlug });
        default:
            return null;
    }
};

export const getOperationsInboxBadgeVariant = (
    item: Pick<OperationsInboxItem, 'urgent' | 'bucket'>,
): 'destructive' | 'secondary' =>
    item.urgent || item.bucket === 'OVERDUE' ? 'destructive' : 'secondary';

export const OPERATIONS_INBOX_BUCKET_ORDER: readonly string[] = [
    'OVERDUE',
    'TODAY',
    'THIS_WEEK',
    'LATER',
];

export const OPERATIONS_INBOX_BUCKET_LABELS: Record<string, string> = {
    OVERDUE: 'Przeterminowane',
    TODAY: 'Dziś',
    THIS_WEEK: 'W tym tygodniu',
    LATER: 'Później',
};

const FALLBACK_BUCKET_LABEL = 'Inne';

export type OperationsInboxBucketGroup = {
    bucket: string;
    label: string;
    items: OperationsInboxItem[];
};

export const groupOperationsInboxItemsByBucket = (
    items: OperationsInboxItem[],
): OperationsInboxBucketGroup[] => {
    const groups: OperationsInboxBucketGroup[] = [];

    for (const bucket of OPERATIONS_INBOX_BUCKET_ORDER) {
        const bucketItems = items.filter((item) => item.bucket === bucket);
        if (bucketItems.length > 0) {
            groups.push({
                bucket,
                label:
                    safeGet(OPERATIONS_INBOX_BUCKET_LABELS, bucket) ?? bucket,
                items: bucketItems,
            });
        }
    }

    const otherItems = items.filter(
        (item) => !OPERATIONS_INBOX_BUCKET_ORDER.includes(item.bucket),
    );
    if (otherItems.length > 0) {
        groups.push({
            bucket: otherItems[0].bucket,
            label: otherItems[0].bucket || FALLBACK_BUCKET_LABEL,
            items: otherItems,
        });
    }

    return groups;
};
