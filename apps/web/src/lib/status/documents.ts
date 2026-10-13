import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseDocumentState,
    CourseDocumentStatus,
} from '@/lib/course-readiness/schemas';
import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

interface DocumentPresentation extends StatusPresentation {
    /** A reviewer picks the rejection; the learner reading their own file is told what to fix. */
    optionLabel?: string;
}

const DOCUMENT_STATUS: Record<CourseDocumentStatus, DocumentPresentation> = {
    MISSING: { label: 'Brak', variant: 'warning' },
    // Delivered and awaiting review either way; the reviewer still picks "Otrzymany".
    RECEIVED: {
        label: 'Do weryfikacji',
        variant: 'pending',
        optionLabel: 'Otrzymany',
    },
    PENDING: { label: 'Do weryfikacji', variant: 'pending' },
    NEEDS_CORRECTION: { label: 'Do poprawy', variant: 'destructive' },
    REJECTED: {
        label: 'Do poprawy',
        variant: 'destructive',
        optionLabel: 'Odrzucony',
    },
    ACCEPTED: { label: 'Zaakceptowany', variant: 'success' },
};

// Formalities read four states, so a document the school holds is never "missing"
// on one row and "received" on another. Mobile pins the same labels.
const DOCUMENT_STATE: Record<CourseDocumentState, StatusPresentation> = {
    MISSING: { label: 'Brakuje', variant: 'warning' },
    DELIVERED: { label: 'Dostarczony, szkoła sprawdza', variant: 'pending' },
    NEEDS_CORRECTION: { label: 'Do poprawy', variant: 'destructive' },
    ACCEPTED: { label: 'Przyjęty', variant: 'success' },
};

export const getDocumentStateLabel = (state: CourseDocumentState): string =>
    safeGet(DOCUMENT_STATE, state)?.label ?? state;

export const getDocumentStateVariant = (
    state: CourseDocumentState,
): BadgeVariant => safeGet(DOCUMENT_STATE, state)?.variant ?? 'secondary';

export const getDocumentStatusLabel = (status: CourseDocumentStatus): string =>
    safeGet(DOCUMENT_STATUS, status)?.label ?? status;

export const getDocumentStatusOptionLabel = (
    status: CourseDocumentStatus,
): string =>
    safeGet(DOCUMENT_STATUS, status)?.optionLabel ??
    getDocumentStatusLabel(status);

export const getDocumentStatusVariant = (
    status: CourseDocumentStatus,
): BadgeVariant => safeGet(DOCUMENT_STATUS, status)?.variant ?? 'secondary';
