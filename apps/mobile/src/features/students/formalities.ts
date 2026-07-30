import { type StudentDetail } from './api';

type Document = StudentDetail['documents'][number];
type Tone = 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';

const STATUS: Record<string, { label: string; tone: Tone }> = {
    MISSING: { label: 'Brak', tone: 'destructive' },
    RECEIVED: { label: 'Otrzymany', tone: 'pending' },
    PENDING: { label: 'Do weryfikacji', tone: 'pending' },
    NEEDS_CORRECTION: { label: 'Do poprawy', tone: 'warning' },
    REJECTED: { label: 'Odrzucony', tone: 'destructive' },
    ACCEPTED: { label: 'Zaakceptowany', tone: 'success' },
};

const UNKNOWN: { label: string; tone: Tone } = {
    label: 'Nieznany',
    tone: 'secondary',
};

export function documentStatus(status: string): { label: string; tone: Tone } {
    return STATUS[status] ?? UNKNOWN;
}

/**
 * Formalities in the order staff needs to act on them.
 *
 * A required document that is missing or rejected blocks the course, so it goes
 * first. A supplied one that nobody has looked at yet is next, because that is
 * somebody's task. Everything settled sinks to the bottom: it is the part that
 * needs no decision.
 *
 * Within a rank the backend's order is kept, so the same list does not reshuffle
 * between two readers.
 */
export function sortFormalities(documents: readonly Document[]): Document[] {
    return [...documents].sort((a, b) => rank(a) - rank(b));
}

function rank(document: Document): number {
    const blocked =
        document.status === 'MISSING' ||
        document.status === 'REJECTED' ||
        document.status === 'NEEDS_CORRECTION';
    if (document.required && blocked) return 0;
    if (document.status === 'RECEIVED' || document.status === 'PENDING')
        return 1;
    if (blocked) return 2;
    return 3;
}

/**
 * How many required formalities are still in the way.
 *
 * Counts the required ones only: an optional document nobody handed in is not a
 * problem, and counting it would make a complete file look incomplete.
 */
export function countBlockingFormalities(
    documents: readonly Document[],
): number {
    return documents.filter(
        (document) =>
            document.required &&
            document.status !== 'ACCEPTED' &&
            document.status !== 'RECEIVED' &&
            document.status !== 'PENDING',
    ).length;
}

const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
    MISSING: { label: 'Bez płatności', tone: 'warning' },
    PENDING: { label: 'W trakcie', tone: 'pending' },
    REQUIRES_ACTION: { label: 'Wymaga potwierdzenia', tone: 'warning' },
    SUCCEEDED: { label: 'Opłacone', tone: 'success' },
    FAILED: { label: 'Nieudane', tone: 'destructive' },
    CANCELLED: { label: 'Anulowane', tone: 'secondary' },
    EXPIRED: { label: 'Wygasłe', tone: 'secondary' },
    REFUNDED: { label: 'Zwrócone', tone: 'secondary' },
    PARTIALLY_REFUNDED: { label: 'Częściowy zwrot', tone: 'secondary' },
};

export function paymentStatus(status: string): { label: string; tone: Tone } {
    return PAYMENT_STATUS[status] ?? UNKNOWN;
}

/**
 * Whether the amounts were withheld rather than absent.
 *
 * The backend drops amounts for a reader without the finance capability
 * (ABAC-03) but keeps the status, because whether a course is paid for is
 * operational. Telling the two apart matters: "Brak kwoty" where the reader is
 * simply not allowed to see it reads as a broken screen, and "0 zł" would be a
 * lie about the school's books.
 */
export function isMoneyWithheld(payment: StudentDetail['payment']): boolean {
    return !!payment && payment.amount === null;
}

/**
 * Hours as the school counts them: whole where whole, one decimal otherwise.
 *
 * A lesson unit is a half hour in this product, so "12,5" has to survive, but
 * printing "12,0" for a round number is noise on a phone.
 */
export function formatUnits(units: number): string {
    return Number.isInteger(units)
        ? String(units)
        : units.toFixed(1).replace('.', ',');
}
