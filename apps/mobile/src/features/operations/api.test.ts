import { mockFetchJson } from '@/test';

import { fetchOperationsInbox, inboxSchema } from './api';

/**
 * QA-MOBILE-018: the school's own AUTOWERA seed had 383 items across four
 * buckets, but the phone only ever asked for one unbucketed page of 50 and
 * threw away the counts that would have said so. This fixture mirrors that
 * real distribution rather than a made-up small one.
 */
const LIVE_RESPONSE = {
    items: [
        {
            id: 'event:1',
            eventType: 'LESSON_DOCUMENTATION_MISSING',
            bucket: 'OVERDUE',
            urgent: true,
            dueAt: null,
            title: 'Brak podpisu dokumentacji',
            subjectType: 'lesson',
            subjectUuid: 'lesson-1',
            enrollmentUuid: null,
            student: null,
            instructor: null,
        },
    ],
    counts: {
        urgent: 12,
        byBucket: [
            { bucket: 'OVERDUE', count: 340 },
            { bucket: 'TODAY', count: 14 },
            { bucket: 'THIS_WEEK', count: 7 },
            { bucket: 'LATER', count: 22 },
        ],
    },
    totalCount: 383,
};

const lastRequestUrl = () =>
    String((globalThis.fetch as jest.Mock).mock.calls[0][0]);

describe('inboxSchema', () => {
    it('accepts the response the backend really sends', () => {
        expect(inboxSchema.safeParse(LIVE_RESPONSE).success).toBe(true);
    });

    it('keeps every bucket count, not just the urgent one', () => {
        const parsed = inboxSchema.parse(LIVE_RESPONSE);

        expect(parsed.counts.byBucket).toEqual(LIVE_RESPONSE.counts.byBucket);
        expect(parsed.totalCount).toBe(383);
    });

    it('defaults byBucket to empty rather than rejecting an older response', () => {
        const parsed = inboxSchema.parse({
            ...LIVE_RESPONSE,
            counts: { urgent: 0 },
        });

        expect(parsed.counts.byBucket).toEqual([]);
    });
});

describe('fetchOperationsInbox', () => {
    it('asks for the backend page ceiling, not a hardcoded 50', async () => {
        mockFetchJson(LIVE_RESPONSE);

        await fetchOperationsInbox('s-1');

        const url = lastRequestUrl();
        expect(url).toContain('limit=100');
        expect(url).not.toContain('bucket=');
    });

    it('narrows the fetch to one bucket when asked, so it fits inside the page ceiling', async () => {
        mockFetchJson(LIVE_RESPONSE);

        await fetchOperationsInbox('s-1', 'TODAY');

        expect(lastRequestUrl()).toContain('bucket=TODAY');
    });
});
