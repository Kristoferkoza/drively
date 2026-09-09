'use client';

import { useEffect, useRef } from 'react';

import { trackFunnelEvent, type FunnelEventType } from './track';

// React renders a component more than once for reasons unrelated to the
// learner, and in development it mounts every effect twice. The backend
// deduplicates by the minute, so neither corrupts the count, but sending four
// requests to have three refused is waste on a page somebody is waiting for.
// `key` is what actually changed: a school uuid, a query, whatever differs.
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

// A separate hook rather than a loop over the one above, because the whole
// point is that a page of twenty schools costs one request: twenty beacons on
// a screen the learner is waiting for would slow down what they measure. `key`
// identifies the result set, not a school.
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
