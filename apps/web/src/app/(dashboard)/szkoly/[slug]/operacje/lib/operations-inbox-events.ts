import {
    Banknote,
    CalendarPlus,
    Car,
    FilePenLine,
    FileText,
    GraduationCap,
    IdCard,
    Inbox,
    PenLine,
    ShoppingBag,
    Stethoscope,
    UserRoundCheck,
    UserRoundCog,
    UserRoundPlus,
    Wallet,
    type LucideIcon,
} from 'lucide-react';

import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { safeGet } from '@/utils/safe-get';

import { STUDENT_INSTALLMENTS_ANCHOR } from '../../kursanci/lib/constants';
import { getSettlementLessonPath } from '../../lekcje/lib/settlement-lesson';
import { getVehicleEditPath } from '../../pojazdy/lib/searchParams';
import type { OperationsInboxItem } from './schemas';

export type OperationsInboxQuickAction = 'assign' | 'plan-first-lesson';

interface OperationsInboxEvent {
    // The row carries one call to action and it names the effect, not the
    // destination ("Udokumentuj jazdę", never "Zobacz szczegóły") - design mockup
    // 03-skrzynka.
    actionLabel: string;
    icon: LucideIcon;
    href?: (
        item: Pick<
            OperationsInboxItem,
            'subjectUuid' | 'lessonUuid' | 'student'
        >,
        schoolSlug: string,
    ) => string;
    // Acted on in the row itself, so the row needs no link.
    quickAction?: OperationsInboxQuickAction;
    instructorLabel?: string;
    // A documentation row is dated by its lesson, the deadline is a day later.
    datedByLesson?: true;
}

// One entry per kind in the backend's PROVIDERS registry, which a test compares.
const OPERATIONS_INBOX_EVENTS: Record<string, OperationsInboxEvent> = {
    LESSON_DOCUMENTATION_MISSING: {
        actionLabel: 'Udokumentuj jazdę',
        icon: FileText,
        href: (_, schoolSlug) =>
            schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'do-uzupelnienia',
            }),
        datedByLesson: true,
    },
    LESSON_SIGNATURE_MISSING: {
        actionLabel: 'Uzupełnij podpis',
        icon: PenLine,
        href: ({ lessonUuid }, schoolSlug) =>
            lessonUuid
                ? schoolRoutes.lessonDocumentation.format({
                      schoolSlug,
                      lessonUuid,
                  })
                : schoolRoutes.lessonTab.format({
                      schoolSlug,
                      tab: 'do-uzupelnienia',
                  }),
        datedByLesson: true,
    },
    LESSON_AMENDMENT_PENDING: {
        actionLabel: 'Rozpatrz korektę',
        icon: FilePenLine,
        // The subject is the lesson, whose documentation holds the decision.
        href: ({ subjectUuid }, schoolSlug) =>
            schoolRoutes.lessonDocumentation.format({
                schoolSlug,
                lessonUuid: subjectUuid,
            }),
    },
    INSTRUCTOR_PROPOSAL_PENDING: {
        // The learner decides; the office can only follow it up or withdraw it.
        actionLabel: 'Zobacz propozycję',
        icon: UserRoundCog,
        href: (_, schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'propozycje',
            }),
    },
    LESSON_REQUIRES_SETTLEMENT: {
        actionLabel: 'Potwierdź jazdę',
        icon: Wallet,
        href: ({ subjectUuid }, schoolSlug) =>
            getSettlementLessonPath(schoolSlug, subjectUuid),
    },
    EXAM_UPCOMING: {
        actionLabel: 'Zobacz egzamin',
        icon: GraduationCap,
        href: (_, schoolSlug) => schoolRoutes.exams.format({ schoolSlug }),
    },
    VEHICLE_DOCUMENT_EXPIRING: {
        // Also a missing inspection or OC date, so it names the dates, not a renewal.
        actionLabel: 'Uzupełnij terminy pojazdu',
        icon: Car,
        href: ({ subjectUuid }, schoolSlug) =>
            getVehicleEditPath(schoolSlug, subjectUuid),
    },
    STUDENT_WAITING_FOR_INSTRUCTOR: {
        actionLabel: 'Przypisz instruktora',
        icon: UserRoundCheck,
        quickAction: 'assign',
        instructorLabel: 'Preferowany',
    },
    STUDENT_WITHOUT_FIRST_LESSON: {
        actionLabel: 'Zaplanuj pierwszą jazdę',
        icon: CalendarPlus,
        quickAction: 'plan-first-lesson',
    },
    STAFF_CERTIFICATE_EXPIRING: {
        actionLabel: 'Odnów uprawnienia',
        icon: IdCard,
        href: ({ subjectUuid }, schoolSlug) =>
            schoolRoutes.staffMember.format({
                schoolSlug,
                staffUuid: subjectUuid,
            }),
    },
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: {
        actionLabel: 'Uzupełnij orzeczenie',
        icon: Stethoscope,
        href: ({ subjectUuid }, schoolSlug) =>
            schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: subjectUuid,
                tab: 'formalnosci',
            }),
    },
    SERVICE_ORDER_AWAITING_FULFILLMENT: {
        actionLabel: 'Zrealizuj usługę',
        icon: ShoppingBag,
        // The orders list has no single-order route, so it opens on the buyer's orders.
        href: ({ student }, schoolSlug) =>
            appendQueryString(
                schoolRoutes.serviceOrders.format({ schoolSlug }),
                new URLSearchParams(student ? { szukaj: student.name } : {}),
            ),
    },
    STAFF_JOIN_REQUEST_PENDING: {
        actionLabel: 'Rozpatrz prośbę',
        icon: UserRoundPlus,
        href: (_, schoolSlug) =>
            schoolRoutes.staffRequests.format({ schoolSlug }),
    },
    PAYMENT_OVERDUE: {
        actionLabel: 'Odnotuj wpłatę',
        icon: Banknote,
        href: ({ subjectUuid }, schoolSlug) =>
            `${schoolRoutes.studentTab.format({
                schoolSlug,
                courseUuid: subjectUuid,
                tab: 'formalnosci',
            })}#${STUDENT_INSTALLMENTS_ANCHOR}`,
    },
};

// An unknown type gets no link rather than a guessed route.
const FALLBACK_EVENT: OperationsInboxEvent = {
    actionLabel: 'Zajmij się sprawą',
    icon: Inbox,
};

// Every kind the inbox produces, so a hand-edited filter never reaches the backend's 400.
export const OPERATIONS_INBOX_EVENT_TYPES = Object.keys(
    OPERATIONS_INBOX_EVENTS,
);

export const getOperationsInboxEvent = (
    eventType: string,
): OperationsInboxEvent =>
    safeGet(OPERATIONS_INBOX_EVENTS, eventType) ?? FALLBACK_EVENT;
