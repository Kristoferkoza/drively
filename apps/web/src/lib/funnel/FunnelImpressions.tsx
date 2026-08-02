'use client';

import type { FunnelEventType } from './track';
import { useFunnelImpressions } from './useFunnelStep';

interface FunnelImpressionsProps {
    event: FunnelEventType;
    /** What makes this a distinct result set; usually the city or the query. */
    stepKey: string;
    schoolUuids: string[];
    category?: string;
}

/**
 * Records one step per school on a server-rendered result page
 * (L26-FUNNEL-02).
 *
 * The sibling of `FunnelStep`, for the same reason: a city page listing twenty
 * schools should not become a client component to be counted. The whole page of
 * schools costs one request, so the measurement does not slow down the page it
 * measures.
 */
export const FunnelImpressions = ({
    event,
    stepKey,
    schoolUuids,
    category,
}: FunnelImpressionsProps) => {
    useFunnelImpressions(event, stepKey, schoolUuids, category);
    return null;
};
