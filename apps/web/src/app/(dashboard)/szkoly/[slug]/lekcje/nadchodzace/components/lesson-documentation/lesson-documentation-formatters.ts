import { formatNumber, formatPracticeHours } from '@/lib/formatters/number';

export const EMPTY_VALUE = '-';
export const PROGRESS_EMPTY_VALUE = 'none';

export const formatOptionalText = (value?: string | null): string => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : EMPTY_VALUE;
};

export const formatOptionalNumber = (value?: number | null): string =>
    value == null ? EMPTY_VALUE : formatNumber(value);

export const formatPracticeUnits = formatPracticeHours;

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
            return 'potwierdzenie w sesji';
        case 'TRUSTED_PROFILE':
        case 'trusted_profile':
            return 'profil zaufany';
        default:
            return trimmed;
    }
};
