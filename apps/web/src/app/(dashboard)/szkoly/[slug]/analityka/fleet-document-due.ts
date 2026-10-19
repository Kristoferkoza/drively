import { formatDate } from '@/lib/formatters/date';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { FleetReport } from './analytics-schemas';

type ExpiringDocument = FleetReport['expiringDocuments'][number];

// The date is what the owner books the inspection for; the count says how urgent it is.
export const formatDocumentDue = ({
    validUntil,
    daysLeft,
}: Pick<ExpiringDocument, 'validUntil' | 'daysLeft'>): string => {
    const distance =
        daysLeft < 0
            ? `${formatDaysPl(-daysLeft)} po terminie`
            : `zostało ${formatDaysPl(daysLeft)}`;
    return `do ${formatDate(validUntil)} (${distance})`;
};
