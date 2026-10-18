import { z } from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { safeGet } from '@/utils/safe-get';

import { STUDENT_INSTALLMENTS_ANCHOR } from '../../kursanci/lib/constants';
import { getSettlementLessonPath } from '../../lekcje/lib/settlement-lesson';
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
    // Set where the deadline is a calendar date, whose midnight is no hour to show.
    dueDateOnly: z.boolean().default(false),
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
    // Present only on documentation items: the lesson whose documentation holds the entry.
    lessonUuid: z.string().nullable().default(null),
});

const operationsInboxResponseSchema = paginatedSchema(
    operationsInboxItemSchema,
).extend({
    // Counts are computed before the filters, `totalCount` after them. A list and
    // not a dictionary: the client camel-cases every key, so `OVERDUE` would
    // arrive as `overdue` and every lookup by enum value would read zero.
    counts: z.object({
        byBucket: z.array(z.object({ bucket: z.string(), count: z.number() })),
        byType: z.array(
            z.object({
                eventType: z.string(),
                label: z.string(),
                count: z.number(),
            }),
        ),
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

// The row carries one call to action and it names the effect, not the
// destination ("Udokumentuj jazdę", never "Zobacz szczegóły") - design mockup
// 03-skrzynka.
const OPERATIONS_INBOX_ACTION_LABELS: Record<string, string> = {
    LESSON_DOCUMENTATION_MISSING: 'Udokumentuj jazdę',
    LESSON_SIGNATURE_MISSING: 'Uzupełnij podpis',
    LESSON_AMENDMENT_PENDING: 'Rozpatrz korektę',
    // The learner decides; the office can only follow it up or withdraw it.
    INSTRUCTOR_PROPOSAL_PENDING: 'Zobacz propozycję',
    LESSON_REQUIRES_SETTLEMENT: 'Potwierdź jazdę',
    EXAM_UPCOMING: 'Zobacz egzamin',
    // Also a missing inspection or OC date, so it names the dates, not a renewal.
    VEHICLE_DOCUMENT_EXPIRING: 'Uzupełnij terminy pojazdu',
    STUDENT_WAITING_FOR_INSTRUCTOR: 'Przypisz instruktora',
    STUDENT_WITHOUT_FIRST_LESSON: 'Zaplanuj pierwszą jazdę',
    STAFF_CERTIFICATE_EXPIRING: 'Odnów uprawnienia',
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: 'Uzupełnij orzeczenie',
    SERVICE_ORDER_AWAITING_FULFILLMENT: 'Zrealizuj usługę',
    STAFF_JOIN_REQUEST_PENDING: 'Rozpatrz prośbę',
    PAYMENT_OVERDUE: 'Odnotuj wpłatę',
};

// Every kind the inbox produces, so a hand-edited filter never reaches the backend's 400.
export const OPERATIONS_INBOX_EVENT_TYPES = Object.keys(
    OPERATIONS_INBOX_ACTION_LABELS,
);

const FALLBACK_ACTION_LABEL = 'Zajmij się sprawą';

export const getOperationsInboxActionLabel = (eventType: string): string =>
    safeGet(OPERATIONS_INBOX_ACTION_LABELS, eventType) ?? FALLBACK_ACTION_LABEL;

// A missing signature opens the documentation of the row's lesson; a missing
// documentation lands in the documentation centre. An unknown type gets no
// link rather than a guessed route.
export const getOperationsInboxItemHref = (
    item: Pick<
        OperationsInboxItem,
        'eventType' | 'subjectUuid' | 'lessonUuid' | 'student'
    >,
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
        case 'LESSON_SIGNATURE_MISSING':
            if (item.lessonUuid) {
                return schoolRoutes.lessonDocumentation.format({
                    schoolSlug,
                    lessonUuid: item.lessonUuid,
                });
            }
            return schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'do-uzupelnienia',
            });
        case 'LESSON_DOCUMENTATION_MISSING':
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
            return getSettlementLessonPath(schoolSlug, item.subjectUuid);
        case 'INSTRUCTOR_PROPOSAL_PENDING':
            return schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'propozycje',
            });
        case 'EXAM_UPCOMING':
            return schoolRoutes.exams.format({ schoolSlug });
        case 'VEHICLE_DOCUMENT_EXPIRING':
            return getVehicleEditPath(schoolSlug, item.subjectUuid);
        // The orders list has no single-order route, so it opens on the buyer's orders.
        case 'SERVICE_ORDER_AWAITING_FULFILLMENT':
            return appendQueryString(
                schoolRoutes.serviceOrders.format({ schoolSlug }),
                new URLSearchParams(
                    item.student ? { szukaj: item.student.name } : {},
                ),
            );
        case 'STAFF_JOIN_REQUEST_PENDING':
            return schoolRoutes.staffRequests.format({ schoolSlug });
        case 'STUDENT_MEDICAL_CERTIFICATE_EXPIRING':
            return schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: item.subjectUuid,
                tab: 'formalnosci',
            });
        case 'PAYMENT_OVERDUE':
            return `${schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: item.subjectUuid,
                tab: 'formalnosci',
            })}#${STUDENT_INSTALLMENTS_ANCHOR}`;
        default:
            return null;
    }
};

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
