import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson } from '@/test';

import { fetchNotifications, notificationSchema } from './api';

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
        expect(result.items[0].title).toBe('Przypomnienie o jeździe');
    });
});
