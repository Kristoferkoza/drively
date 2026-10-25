import { type BadgeVariant } from '@/components/ui';

import { type StudentDetail } from './api';

type Document = StudentDetail['documents'][number];

const STATUS: Record<string, { label: string; tone: BadgeVariant }> = {
    MISSING: { label: 'Brak', tone: 'destructive' },
    // Delivered and awaiting review either way, as on the web panel.
    RECEIVED: { label: 'Do weryfikacji', tone: 'pending' },
    PENDING: { label: 'Do weryfikacji', tone: 'pending' },
    NEEDS_CORRECTION: { label: 'Do poprawy', tone: 'warning' },
    REJECTED: { label: 'Odrzucony', tone: 'destructive' },
    ACCEPTED: { label: 'Zaakceptowany', tone: 'success' },
};

const UNKNOWN: { label: string; tone: BadgeVariant } = {
    label: 'Nieznany',
    tone: 'default',
};

export function documentStatus(status: string): {
    label: string;
    tone: BadgeVariant;
} {
    return STATUS[status] ?? UNKNOWN;
}

// A required document that is missing or rejected blocks the course, so it goes
// first; a supplied one nobody has looked at is somebody's task; everything settled
// sinks. Within a rank the backend's order is kept, so the list does not reshuffle.
export function sortFormalities(documents: readonly Document[]): Document[] {
    return [...documents].sort((a, b) => rank(a) - rank(b));
}

const isAwaitingReview = (status: string) =>
    status === 'RECEIVED' || status === 'PENDING';

// Still owed by the learner: missing, rejected, sent back, or a status this client
// does not know yet, which must not hide an outstanding paper.
const isOutstanding = (status: string) =>
    status !== 'ACCEPTED' && !isAwaitingReview(status);

// Required only: an optional document nobody handed in is not a problem, and
// counting it would make a complete file look incomplete.
export function isBlockingDocument(document: Document): boolean {
    return document.required && isOutstanding(document.status);
}

function rank(document: Document): number {
    if (isBlockingDocument(document)) return 0;
    if (isAwaitingReview(document.status)) return 1;
    if (isOutstanding(document.status)) return 2;
    return 3;
}

export function countBlockingFormalities(
    documents: readonly Document[],
): number {
    return documents.filter(isBlockingDocument).length;
}

// The course's settlement, which the backend derives from instalments, the checkout
// and money paid before import (`selectors/course_settlement.py`).
const PAYMENT_STATUS: Record<string, { label: string; tone: BadgeVariant }> = {
    OVERDUE: { label: 'Zaległość', tone: 'destructive' },
    PAID: { label: 'Opłacona', tone: 'success' },
    PARTIALLY_PAID: { label: 'Częściowo opłacona', tone: 'warning' },
    MISSING: { label: 'Brak wpłat', tone: 'pending' },
};

export function paymentStatus(status: string): {
    label: string;
    tone: BadgeVariant;
} {
    return PAYMENT_STATUS[status] ?? UNKNOWN;
}

// The backend drops amounts for a reader without the finance capability but keeps
// the status. Telling the two apart matters: a missing-amount label where the reader
// may simply not see it reads as a broken screen, and a zero would misstate the books.
export function isMoneyWithheld(payment: StudentDetail['payment']): boolean {
    return !!payment && payment.amount === null;
}

// A lesson unit is a half hour in this product, so "12,5" has to survive, but
// printing "12,0" for a round number is noise on a phone.
export function formatUnits(units: number): string {
    return Number.isInteger(units)
        ? String(units)
        : units.toFixed(1).replace('.', ',');
}
