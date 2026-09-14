'use client';

import type { FunnelEventType } from './track';
import { useFunnelImpressions } from './use-funnel-step';

interface FunnelImpressionsProps {
    event: FunnelEventType;
    /** What makes this a distinct result set; usually the city or the query. */
    stepKey: string;
    schoolUuids: string[];
    category?: string;
}

// The sibling of `FunnelStep`: a city page listing twenty schools should not
// become a client component to be counted, and the whole page costs one request.
export const FunnelImpressions = ({
    event,
    stepKey,
    schoolUuids,
    category,
}: FunnelImpressionsProps) => {
    useFunnelImpressions(event, stepKey, schoolUuids, category);
    return null;
};
