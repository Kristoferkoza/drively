'use client';

import { useEffect, useRef } from 'react';

import { trackFunnelEvent, type FunnelEventType } from './track';

/**
 * Records a funnel step once per distinct occurrence (L26-FUNNEL-01).
 *
 * React renders a component more than once for reasons that have nothing to do
 * with the learner, and in development it mounts every effect twice. The backend
 * deduplicates by the minute, so neither would corrupt the count, but sending
 * four identical requests to have three refused is still waste on a page the
 * learner is waiting for. `key` is what actually changed: give it the school
 * uuid, the query, whatever makes this occurrence a different step.
 */
export function useFunnelStep(
    eventType: FunnelEventType,
    key: string | null,
    subject: { schoolUuid?: string; category?: string } = {},
): void {
    const lastSent = useRef<string | null>(null);
    const { schoolUuid, category } = subject;

    useEffect(() => {
        if (key === null || lastSent.current === key) return;
        lastSent.current = key;
        trackFunnelEvent(eventType, { schoolUuid, category });
    }, [eventType, key, schoolUuid, category]);
}
