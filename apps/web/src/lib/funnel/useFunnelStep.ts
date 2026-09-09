'use client';

import { useEffect, useRef } from 'react';

import { trackFunnelEvent, type FunnelEventType } from './track';

// React re-renders for reasons unrelated to the learner and mounts every effect
// twice in development. The backend deduplicates by the minute, but sending four
// requests to have three refused is waste on a page somebody is waiting for.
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

// A separate hook rather than a loop: a page of twenty schools costs one request,
// and twenty beacons would slow down what they measure. `key` is the result set.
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
