import { formatNumber } from '@/lib/formatters/number';

export const EMPTY_VALUE = '—';
export const PROGRESS_EMPTY_VALUE = 'none';

export const formatOptionalText = (value?: string | null): string => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : EMPTY_VALUE;
};

export const formatOptionalNumber = (value?: number | null): string =>
    value == null ? EMPTY_VALUE : formatNumber(value);

export const formatPracticeUnits = (value: number): string => {
    const formatted = new Intl.NumberFormat('pl-PL', {
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value);

    return `${formatted} godz.`;
};


const signatureMethodLabels: Record<string, string> = {
    PAPER: 'papierowo',
    QUALIFIED_SIGNATURE: 'podpis kwalifikowany',
    SESSION_CONFIRMATION: 'potwierdzenie w sesji',
    TRUSTED_PROFILE: 'profil zaufany',
    paper: 'papierowo',
    qualified_signature: 'podpis kwalifikowany',
    session_confirmation: 'potwierdzenie w sesji',
    trusted_profile: 'profil zaufany',
};

export const formatSignatureMethod = (value?: string | null): string => {
    const trimmed = value?.trim();
    if (!trimmed) return '';
    return signatureMethodLabels[trimmed] ?? trimmed;
};
