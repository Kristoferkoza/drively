import { z } from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import { schoolRoutes } from '@/lib/routes';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { safeGet } from '@/utils/safe-get';

import { getVehicleEditPath } from '../../pojazdy/lib/searchParams';

const operationsInboxPersonSchema = z.object({
    uuid: z.string(),
    name: z.string(),
});

const operationsInboxOwnerSchema = z.object({
    membershipUuid: z.string(),
    name: z.string(),
});

// Present only on VEHICLE_DOCUMENT_EXPIRING: the subject is a vehicle rather
// than a person, so it cannot ride in student/instructor/owner above
// - apps/backend/apps/schools/selectors/operations_inbox.py.
const operationsInboxVehicleSchema = z.object({
    uuid: z.string(),
    brand: z.string(),
    model: z.string(),
    registrationNumber: z.string(),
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
    vehicle: operationsInboxVehicleSchema.nullable(),
});

const operationsInboxResponseSchema = paginatedSchema(
    operationsInboxItemSchema,
).extend({
    // Counts are computed before the filters, `totalCount` after them. A list and
    // not a dictionary: the client camel-cases every key, so `OVERDUE` would
    // arrive as `overdue` and every lookup by enum value would read zero.
    counts: z.object({
        byBucket: z.array(z.object({ bucket: z.string(), count: z.number() })),
        byType: z.array(z.object({ eventType: z.string(), count: z.number() })),
        urgent: z.number(),
        total: z.number(),
    }),
    // Per bucket after the filters and before paging: what a bucket heading holds.
    totalByBucket: z.array(z.object({ bucket: z.string(), count: z.number() })),
});

export const rawOperationsInboxResponseSchema = createRawSchema(
    operationsInboxResponseSchema,
);

export type OperationsInboxItem = z.infer<typeof operationsInboxItemSchema>;
export type OperationsInboxResponse = z.infer<
    typeof operationsInboxResponseSchema
>;

// Every event type the backend emits needs a row. A missing entry used to fall
// through to the raw enum, so a Polish inbox showed STAFF_CERTIFICATE_EXPIRING;
// an unknown one is now named generically rather than echoed.
export const OPERATIONS_INBOX_EVENT_TYPE_LABELS: Record<string, string> = {
    LESSON_DOCUMENTATION_MISSING: 'Brak dokumentacji jazdy',
    LESSON_SIGNATURE_MISSING: 'Brak podpisu na wpisie',
    LESSON_AMENDMENT_PENDING: 'Korekta wpisu do rozpatrzenia',
    INSTRUCTOR_PROPOSAL_PENDING: 'Propozycja instruktora do decyzji',
    LESSON_REQUIRES_SETTLEMENT: 'Jazda do rozliczenia',
    EXAM_UPCOMING: 'Zbliżający się egzamin',
    VEHICLE_DOCUMENT_EXPIRING: 'Wygasający dokument pojazdu',
    STUDENT_WAITING_FOR_INSTRUCTOR: 'Kursant czeka na instruktora',
    STUDENT_WITHOUT_FIRST_LESSON: 'Brak pierwszej jazdy',
    STAFF_CERTIFICATE_EXPIRING: 'Kończąca się ważność uprawnień',
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: 'Kończąca się ważność orzeczenia',
};

const FALLBACK_EVENT_TYPE_LABEL = 'Sprawa operacyjna';

export const getOperationsInboxEventTypeLabel = (eventType: string): string =>
    safeGet(OPERATIONS_INBOX_EVENT_TYPE_LABELS, eventType) ??
    FALLBACK_EVENT_TYPE_LABEL;

// The row carries one call to action and it names the effect, not the
// destination ("Udokumentuj jazdę", never "Zobacz szczegóły") - design mockup
// 03-skrzynka.
const OPERATIONS_INBOX_ACTION_LABELS: Record<string, string> = {
    LESSON_DOCUMENTATION_MISSING: 'Udokumentuj jazdę',
    LESSON_SIGNATURE_MISSING: 'Uzupełnij podpis',
    LESSON_AMENDMENT_PENDING: 'Rozpatrz korektę',
    // The learner decides; the office can only follow it up or withdraw it.
    INSTRUCTOR_PROPOSAL_PENDING: 'Zobacz propozycję',
    LESSON_REQUIRES_SETTLEMENT: 'Rozlicz jazdę',
    EXAM_UPCOMING: 'Zobacz egzamin',
    VEHICLE_DOCUMENT_EXPIRING: 'Odnów dokument pojazdu',
    STUDENT_WAITING_FOR_INSTRUCTOR: 'Przypisz instruktora',
    STUDENT_WITHOUT_FIRST_LESSON: 'Zaplanuj pierwszą jazdę',
    STAFF_CERTIFICATE_EXPIRING: 'Odnów uprawnienia',
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: 'Uzupełnij orzeczenie',
};

const FALLBACK_ACTION_LABEL = 'Zajmij się sprawą';

export const getOperationsInboxActionLabel = (eventType: string): string =>
    safeGet(OPERATIONS_INBOX_ACTION_LABELS, eventType) ?? FALLBACK_ACTION_LABEL;

// Documentation rows land in the documentation centre, because the subject uuid
// is the official entry rather than the lesson and a dialog has no way to open.
// An unknown type gets no link rather than a guessed route.
export const getOperationsInboxItemHref = (
    item: Pick<OperationsInboxItem, 'eventType' | 'subjectUuid'>,
    schoolSlug: string,
): string | null => {
    switch (item.eventType) {
        case 'STAFF_CERTIFICATE_EXPIRING':
            return schoolRoutes.staffMember.format({
                schoolSlug,
                staffUuid: item.subjectUuid,
            });
        case 'STUDENT_WAITING_FOR_INSTRUCTOR':
            return schoolRoutes.studentsWaitingInstructor.format({
                schoolSlug,
            });
        case 'STUDENT_WITHOUT_FIRST_LESSON':
            return schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: item.subjectUuid,
                tab: 'lekcje',
            });
        case 'LESSON_DOCUMENTATION_MISSING':
        case 'LESSON_SIGNATURE_MISSING':
            return schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'do-uzupelnienia',
            });
        // The subject is the lesson, whose documentation holds the decision.
        case 'LESSON_AMENDMENT_PENDING':
            return schoolRoutes.lessonDocumentation.format({
                schoolSlug,
                lessonUuid: item.subjectUuid,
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
            return schoolRoutes.exams.format({ schoolSlug });
        case 'VEHICLE_DOCUMENT_EXPIRING':
            return getVehicleEditPath(schoolSlug, item.subjectUuid);
        case 'STUDENT_MEDICAL_CERTIFICATE_EXPIRING':
            return schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: item.subjectUuid,
                tab: 'formalnosci',
            });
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
    OVERDUE: 'Po terminie',
    TODAY: 'Dzisiaj',
    THIS_WEEK: 'W tym tygodniu',
    LATER: 'Później',
};

/** Marker colour per bucket; red is reserved for a real missed deadline. */
export const OPERATIONS_INBOX_BUCKET_MARKER_CLASSES: Record<string, string> = {
    OVERDUE: 'bg-red-600',
    TODAY: 'bg-blue-600',
    THIS_WEEK: 'bg-blue-600/50',
    LATER: 'bg-muted-foreground',
};

const FALLBACK_BUCKET_LABEL = 'Inne';

export type OperationsInboxBucketGroup = {
    bucket: string;
    label: string;
    items: OperationsInboxItem[];
    /** The bucket's size across every page, from the backend, not `items.length`. */
    count: number;
};

type BucketTotal = OperationsInboxResponse['totalByBucket'][number];

export const groupOperationsInboxItemsByBucket = (
    items: OperationsInboxItem[],
    totalByBucket: readonly BucketTotal[],
): OperationsInboxBucketGroup[] => {
    const groups: OperationsInboxBucketGroup[] = [];
    const totalFor = (bucket: string, fallback: number) =>
        totalByBucket.find((entry) => entry.bucket === bucket)?.count ??
        fallback;

    for (const bucket of OPERATIONS_INBOX_BUCKET_ORDER) {
        const bucketItems = items.filter((item) => item.bucket === bucket);
        if (bucketItems.length > 0) {
            groups.push({
                bucket,
                label:
                    safeGet(OPERATIONS_INBOX_BUCKET_LABELS, bucket) ?? bucket,
                items: bucketItems,
                count: totalFor(bucket, bucketItems.length),
            });
        }
    }

    const otherItems = items.filter(
        (item) => !OPERATIONS_INBOX_BUCKET_ORDER.includes(item.bucket),
    );
    const [firstOther] = otherItems;
    if (firstOther) {
        const otherTotal = totalByBucket
            .filter(
                (entry) =>
                    !OPERATIONS_INBOX_BUCKET_ORDER.includes(entry.bucket),
            )
            .reduce((sum, entry) => sum + entry.count, 0);
        groups.push({
            bucket: firstOther.bucket,
            label: firstOther.bucket || FALLBACK_BUCKET_LABEL,
            items: otherItems,
            count: otherTotal || otherItems.length,
        });
    }

    return groups;
};
