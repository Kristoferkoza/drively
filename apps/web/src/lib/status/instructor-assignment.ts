import type { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';

import type { studentWaitEstimateSchema } from '@/lib/instructor-assignment/schemas';
import { safeGet } from '@/utils/safe-get';

type WaitEstimateLevel = z.infer<typeof studentWaitEstimateSchema>['level'];

// The waiting queue and the operations dashboard read a wait the same way. The
// learner's own card keeps its own map, because there an assigned instructor is
// the good outcome rather than a neutral one.
const WAIT_ESTIMATE_VARIANT: Record<WaitEstimateLevel, BadgeVariant> = {
    ASSIGNED: 'secondary',
    UNKNOWN: 'secondary',
    SHORT: 'success',
    MEDIUM: 'warning',
    LONG: 'warning',
    VERY_LONG: 'destructive',
};

export const getWaitEstimateVariant = (
    level: WaitEstimateLevel,
): BadgeVariant => safeGet(WAIT_ESTIMATE_VARIANT, level) ?? 'secondary';
