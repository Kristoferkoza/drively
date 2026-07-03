import type { BadgeVariant } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';

export const getSubmissionStatusBadgeVariant = (
    status: DriverZoneModerationSubmission['status'],
): BadgeVariant => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'ARCHIVED' || status === 'REJECTED') return 'destructive';

    return 'pending';
};

export const getSubmissionSalaryRangeLabel = (
    post: DriverZoneModerationSubmission,
): string => {
    if (post.jobSalaryMin === null || post.jobSalaryMax === null) {
        return '';
    }

    const salaryMin = post.jobSalaryMin.toLocaleString('pl-PL');

    return `${salaryMin} - ${formatMoney(post.jobSalaryMax)}`;
};

export const getBooleanLabel = (value: boolean | null): string | null => {
    if (value === null) return null;

    return value ? 'Tak' : 'Nie';
};
