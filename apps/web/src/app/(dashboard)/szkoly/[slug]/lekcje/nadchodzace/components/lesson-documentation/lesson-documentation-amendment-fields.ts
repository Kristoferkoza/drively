import type { BadgeVariant } from '@/components/ui/badge';

import type {
    LessonEntryAmendmentFieldName,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
} from '@/lib/lesson/documentation-schemas';

// Format hints for the fields this panel knows how to explain. The set of
// correctable fields itself comes from the backend (L26-HYG-07), so a field
// added there and not described here renders without a hint rather than
// disappearing - a missing sentence is a smaller problem than a missing field.
const FALLBACK_DESCRIPTION = { helper: '', placeholder: '' };

export const getAmendmentFieldDescription = (
    fieldName: LessonEntryAmendmentFieldName,
): { helper: string; placeholder: string } => {
    switch (fieldName) {
        case 'lessonDate':
            return {
                helper: 'Format: RRRR-MM-DD.',
                placeholder: '2026-06-29',
            };
        case 'startedAt':
            return {
                helper: 'Format ISO z datą i strefą czasową.',
                placeholder: '2026-06-29T09:00:00+02:00',
            };
        case 'endedAt':
            return {
                helper: 'Format ISO z datą i strefą czasową.',
                placeholder: '2026-06-29T10:30:00+02:00',
            };
        case 'durationMinutes':
            return {
                helper: 'Liczba minut od 1 do 600.',
                placeholder: '90',
            };
        case 'practiceUnits':
            return {
                helper: 'Liczba od 0.25 do 10.00.',
                placeholder: '2.00',
            };
        case 'kilometers':
            return {
                helper: 'Liczba od 0.0 do 1000.0.',
                placeholder: '18.5',
            };
        case 'officialTopic':
            return {
                helper: 'Krótki temat do wpisu oficjalnego.',
                placeholder: 'Ruch miejski: skrzyżowania równorzędne.',
            };
        case 'vehicleRegistrationSnapshot':
            return {
                helper: 'Numer rejestracyjny z dnia lekcji.',
                placeholder: 'KR 12345',
            };
        case 'instructorRecordNumberSnapshot':
            return {
                helper: 'Numer ewidencyjny prowadzącego zajęcia.',
                placeholder: 'INS/1234/WA',
            };
        case 'status':
            return {
                helper: 'Wybierz docelowy status z listy dostępnej dla tej lekcji.',
                placeholder: '',
            };
        default:
            return FALLBACK_DESCRIPTION;
    }
};

export const getAmendmentStatusVariant = (
    status: LessonEntryAmendmentStatus,
): BadgeVariant => {
    switch (status) {
        case 'pending':
            return 'pending';
        case 'approved':
            return 'success';
        case 'rejected':
            return 'destructive';
    }
};

export const canRequestAmendmentForEntry = (
    entry: LessonOfficialEntry | null,
): boolean => {
    if (!entry) return false;
    return Boolean(
        entry.lockedAt ||
        entry.status === 'locked' ||
        entry.status === 'signed' ||
        entry.instructorSignedAt ||
        entry.studentSignedAt,
    );
};
