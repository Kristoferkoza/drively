import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson } from '@/test';

import {
    fetchNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    notificationSchema,
} from './api';

const RAW = {
    uuid: 'n-1',
    type: 'lesson_reminder',
    title: 'Przypomnienie o jeździe',
    message: 'Jutro o 10:00',
    status: 'info',
    priority: 'medium',
    read: false,
    createdAt: '2026-07-15T09:00:00Z',
    schoolName: 'OSK Alfa',
};

describe('notificationSchema', () => {
    it('degrades an unknown notification type to system', () => {
        const parsed = notificationSchema.parse({ ...RAW, type: 'brand_new' });
        expect(parsed.type).toBe('system');
    });

    // The backend has sent this type since the join-request decision shipped,
    // and the mirror did not list it, so every one of them arrived as 'system'.
    it('keeps the school join decision type rather than relabelling it', () => {
        const parsed = notificationSchema.parse({
            ...RAW,
            type: 'school_join_request_decided',
        });
        expect(parsed.type).toBe('school_join_request_decided');
    });
});

describe('fetchNotifications', () => {
    it('fetches and validates the inbox response', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({
            items: [RAW],
            totalCount: 1,
            unreadCount: 1,
            channels: ['platform'],
        });

        const result = await fetchNotifications();

        expect(result.unreadCount).toBe(1);
        expect(result.items).toHaveLength(1);
        expect(result.items[0]?.title).toBe('Przypomnienie o jeździe');
    });

    it('omits the status query for the default (all) filter', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [],
            totalCount: 0,
            unreadCount: 0,
        });

        await fetchNotifications();

        expect(fetchMock.mock.calls[0]?.[0]).toMatch(
            /\/api\/v1\/auth\/notifications\/$/,
        );
    });

    it('sends status=unread for the unread filter', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [],
            totalCount: 0,
            unreadCount: 0,
        });

        await fetchNotifications('unread');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/auth/notifications/?status=unread',
        );
    });
});

describe('markNotificationRead', () => {
    it('POSTs to the read endpoint and returns the unread count', async () => {
        await saveTokens('access-1', 'refresh-1');
        // The real endpoint returns `{ notification, unreadCount }`; the schema
        // keeps only unreadCount. Mock the full shape to prove the strip works.
        const fetchMock = mockFetchJson({
            notification: { ...RAW, read: true },
            unreadCount: 2,
        });

        const result = await markNotificationRead('n-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/auth/notifications/n-1/read/',
        );
        expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
        expect(result.unreadCount).toBe(2);
    });
});

describe('markAllNotificationsRead', () => {
    it('POSTs to the read-all endpoint', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ updatedCount: 3, unreadCount: 0 });

        const result = await markAllNotificationsRead();

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/auth/notifications/read-all/',
        );
        expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
        expect(result.unreadCount).toBe(0);
    });
});
