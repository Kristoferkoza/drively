import type { BadgeVariant } from '@/components/ui/badge';

import type { CourseDocumentStatus } from '@/lib/course-readiness/schemas';
import { safeGet } from '@/utils/safeGet';

import type { StatusPresentation } from './presentation';

interface DocumentPresentation extends StatusPresentation {
    /**
     * Wording used when the status is offered as a choice rather than reported.
     * A reviewer picks "Odrzucony", but the learner reading their own file is
     * told what to do about it, which is "Do poprawy".
     */
    optionLabel?: string;
}

const DOCUMENT_STATUS: Record<CourseDocumentStatus, DocumentPresentation> = {
    MISSING: { label: 'Brak', variant: 'warning' },
    RECEIVED: { label: 'Otrzymany', variant: 'pending' },
    PENDING: { label: 'Do weryfikacji', variant: 'pending' },
    NEEDS_CORRECTION: { label: 'Do poprawy', variant: 'destructive' },
    REJECTED: {
        label: 'Do poprawy',
        variant: 'destructive',
        optionLabel: 'Odrzucony',
    },
    ACCEPTED: { label: 'Zaakceptowany', variant: 'success' },
};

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
