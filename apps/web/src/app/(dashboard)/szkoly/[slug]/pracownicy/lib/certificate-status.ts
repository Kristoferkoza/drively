import type { BadgeVariant } from '@/components/ui/badge';

import { formatDaysPl } from '@/utils/pluralize-pl';
import { safeGet } from '@/utils/safe-get';

const EXPIRY_WARNING_DAYS = 30;
const DAY_MS = 1000 * 60 * 60 * 24;

interface CertificateStatus {
    label: string;
    variant: BadgeVariant;
}

export const getCertificateStatus = (
    validUntil: Date | null,
    now = new Date(),
): CertificateStatus => {
    if (!validUntil) return { label: 'Nieprowadzone', variant: 'default' };

    const days = Math.ceil((validUntil.getTime() - now.getTime()) / DAY_MS);
    if (days < 0) return { label: 'Po terminie', variant: 'destructive' };
    if (days === 0) return { label: 'Dziś', variant: 'warning' };
    if (days <= EXPIRY_WARNING_DAYS) {
        return { label: `Za ${formatDaysPl(days)}`, variant: 'warning' };
    }
    return { label: 'Ważne', variant: 'success' };
};

const CERTIFICATES = [
    { key: 'medicalExamValidUntil', name: 'Badania lekarskie' },
    { key: 'psychologicalExamValidUntil', name: 'Badania psychologiczne' },
    { key: 'instructorLicenceValidUntil', name: 'Legitymacja' },
] as const;

type CertificateDates = Record<
    (typeof CERTIFICATES)[number]['key'],
    Date | null
>;

// The roster's one badge is the nearest tracked date; with none tracked there
// is nothing to show, since an empty date means the school does not keep it.
export const getNearestCertificateStatus = (
    member: CertificateDates,
    now = new Date(),
): CertificateStatus | null => {
    const nearest = CERTIFICATES.flatMap(({ key, name }) => {
        const validUntil = safeGet(member, key);
        return validUntil ? [{ name, validUntil }] : [];
    }).sort(
        (first, second) =>
            first.validUntil.getTime() - second.validUntil.getTime(),
    )[0];
    if (!nearest) return null;

    const status = getCertificateStatus(nearest.validUntil, now);
    if (status.variant === 'success') return status;
    return {
        label: `${nearest.name} ${status.label.toLowerCase()}`,
        variant: status.variant,
    };
};
