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

// Present only on VEHICLE_DOCUMENT_EXPIRING: the subject is a vehicle rather
// than a person, so it cannot ride in student/instructor/owner above
// (QA-MOBILE-019) - apps/backend/apps/schools/selectors/operations_inbox.py.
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

const operationsInboxResponseSchema = z.object({
    items: z.array(operationsInboxItemSchema),
    // counts are computed before the filters (they label the filter controls),
    // totalCount after them (the size of the paged list). L26-OPS-02.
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

export const rawOperationsInboxResponseSchema = createRawSchema(
    operationsInboxResponseSchema,
);

export type OperationsInboxItem = z.infer<typeof operationsInboxItemSchema>;
export type OperationsInboxResponse = z.infer<
    typeof operationsInboxResponseSchema
>;

// Every event type the backend emits needs a row here. A missing entry used to
// fall through to the raw enum, so a Polish inbox showed badges reading
// STAFF_CERTIFICATE_EXPIRING, the label has to be added with the event, and an
// unknown one is named generically rather than echoed.
export const OPERATIONS_INBOX_EVENT_TYPE_LABELS: Record<string, string> = {
    LESSON_DOCUMENTATION_MISSING: 'Brak dokumentacji jazdy',
    LESSON_SIGNATURE_MISSING: 'Brak podpisu na wpisie',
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
    INSTRUCTOR_PROPOSAL_PENDING: 'Rozpatrz propozycję',
    LESSON_REQUIRES_SETTLEMENT: 'Rozlicz jazdę',
    EXAM_UPCOMING: 'Przygotuj egzamin',
    VEHICLE_DOCUMENT_EXPIRING: 'Odnów dokument pojazdu',
    STUDENT_WAITING_FOR_INSTRUCTOR: 'Przypisz instruktora',
    STUDENT_WITHOUT_FIRST_LESSON: 'Zaplanuj pierwszą jazdę',
    STAFF_CERTIFICATE_EXPIRING: 'Odnów uprawnienia',
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: 'Uzupełnij orzeczenie',
};

const FALLBACK_ACTION_LABEL = 'Zajmij się sprawą';

export const getOperationsInboxActionLabel = (eventType: string): string =>
    safeGet(OPERATIONS_INBOX_ACTION_LABELS, eventType) ?? FALLBACK_ACTION_LABEL;

// L26-OPS-01 s4: every case leads to the work context that closes it.
// Documentation rows land in the documentation centre (the subject uuid is the
// official entry, not the lesson, so a single dialog has no way to open), the
// rest in their own tabs; an unknown type gets no link rather than a guessed
// route.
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
