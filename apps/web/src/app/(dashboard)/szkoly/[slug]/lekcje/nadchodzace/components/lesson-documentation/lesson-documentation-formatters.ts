import { formatDateTime } from '@/lib/formatters/date';
import { formatNumber, formatPracticeHours } from '@/lib/formatters/number';
import { EMPTY_VALUE, formatOptionalText } from '@/lib/print/text';

export { EMPTY_VALUE, formatOptionalText };

export const formatOptionalNumber = (value?: number | null): string =>
    value == null ? EMPTY_VALUE : formatNumber(value);

export const formatPracticeUnits = formatPracticeHours;

export const formatNullablePracticeUnits = (value: number | null): string =>
    value == null ? EMPTY_VALUE : formatPracticeUnits(value);

// The same 60-minute unit the backend divides by. The hint used to claim a
// 45-minute unit that nothing computes, and an instructor following it overstated
// logged hours by a third.
const PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES = 90;
const MINUTES_PER_PRACTICE_UNIT = 60;

export const getPracticeUnitsFieldDescription = (): string => {
    const exampleUnits =
        PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES / MINUTES_PER_PRACTICE_UNIT;
    return `Np. ${formatNumber(exampleUnits)} dla ${PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES} minut przy jednostce ${MINUTES_PER_PRACTICE_UNIT}-minutowej.`;
};

// The export stores how it was produced; the print view is the only producer.
export const formatExportFormat = (value: string): string =>
    value === 'print_payload' ? 'Wydruk' : value;

// The web server's own fetch reaches the backend as "node", which is nobody's device.
export const isServerFetchUserAgent = (userAgent: string): boolean =>
    /^(node|undici)\b/i.test(userAgent.trim());

export const formatSignatureMethod = (value?: string | null): string => {
    const trimmed = value?.trim();
    if (!trimmed) return '';

    switch (trimmed) {
        case 'PAPER':
        case 'paper':
            return 'papierowo';
        case 'QUALIFIED_SIGNATURE':
        case 'qualified_signature':
            return 'podpis kwalifikowany';
        case 'SESSION_CONFIRMATION':
        case 'session_confirmation':
            return 'potwierdzenie po zalogowaniu';
        case 'TRUSTED_PROFILE':
        case 'trusted_profile':
            return 'profil zaufany';
        default:
            return trimmed;
    }
};

export const formatSignature = (
    signedAt: Date | null,
    method: string,
): string => {
    if (!signedAt) return 'Oczekuje';

    const methodLabel = formatSignatureMethod(method);
    return methodLabel
        ? `${formatDateTime(signedAt)} · ${methodLabel}`
        : formatDateTime(signedAt);
};

export const formatLock = (
    lockedAt: Date | null,
    lockedByName: string,
): string => {
    if (!lockedAt) return 'Nie zablokowano';

    return lockedByName
        ? `${formatDateTime(lockedAt)} · ${lockedByName}`
        : formatDateTime(lockedAt);
};

/** What the card waits for next, so an entry the instructor signed no longer asks for that signature. */
export const getOfficialEntrySignatureHint = ({
    instructorSigned,
    studentSigned,
    locked,
    canSign,
}: {
    instructorSigned: boolean;
    studentSigned: boolean;
    locked: boolean;
    canSign: boolean;
}): string => {
    if (locked) {
        return 'Wpis jest zablokowany. Każda zmiana wymaga zgłoszenia korekty.';
    }
    if (!instructorSigned && !canSign) {
        return 'Karta czeka na podpis instruktora prowadzącego tę jazdę, który składa go na swoim koncie. Potem podpisuje kursant, w swoim panelu kursu.';
    }
    if (!instructorSigned) {
        return 'Najpierw podpisz wpis jako instruktor. Kursant podpisuje kartę sam, w swoim panelu kursu, a Ty blokujesz dokumentację po obu podpisach.';
    }
    if (!studentSigned) {
        return 'Wpis jest podpisany przez instruktora. Karta czeka na podpis kursanta, który składa go w swoim panelu kursu; po nim zablokuj dokumentację.';
    }
    return 'Oba podpisy są złożone. Zablokuj wpis, żeby zamknąć dokumentację lekcji.';
};
