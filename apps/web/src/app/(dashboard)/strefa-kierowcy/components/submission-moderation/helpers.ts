import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';

const SUBMISSION_STATUS_VARIANT: Record<
    DriverZoneModerationSubmission['status'],
    BadgeVariant
> = {
    PENDING: 'pending',
    CHANGES_REQUESTED: 'pending',
    PUBLISHED: 'success',
    REJECTED: 'destructive',
    ARCHIVED: 'destructive',
};

export const getSubmissionStatusBadgeVariant = (
    status: DriverZoneModerationSubmission['status'],
): BadgeVariant => safeGet(SUBMISSION_STATUS_VARIANT, status) ?? 'secondary';
