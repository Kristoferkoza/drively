import type { BadgeVariant } from '@/components/ui/badge';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';

export const getSubmissionStatusBadgeVariant = (
    status: DriverZoneModerationSubmission['status'],
): BadgeVariant => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'ARCHIVED' || status === 'REJECTED') return 'destructive';

    return 'pending';
};
