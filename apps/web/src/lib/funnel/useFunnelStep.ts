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

/**
 * Records one step for every school on a result page (L26-AN-04).
 *
 * A separate hook rather than a loop over the one above, because the whole
 * point is that a page of twenty schools costs one request: twenty beacons on
 * the screen the learner is waiting for would be a measurement that slows down
 * what it measures. `key` identifies the result set, not a school.
 */
export function useFunnelImpressions(
    eventType: FunnelEventType,
    key: string | null,
    schoolUuids: string[],
    category?: string,
): void {
    const lastSent = useRef<string | null>(null);
    const joined = schoolUuids.join(',');

    useEffect(() => {
        if (key === null || !joined || lastSent.current === key) return;
        lastSent.current = key;
        trackFunnelEvent(eventType, {
            schoolUuids: joined.split(','),
            category,
        });
    }, [eventType, key, joined, category]);
}
