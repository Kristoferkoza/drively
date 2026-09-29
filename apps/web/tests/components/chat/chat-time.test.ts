import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatChatDayLabel,
    formatChatTime,
    groupChatMessagesByDay,
} from '@/components/chat/chat-time';

interface TestMessage {
    id: number;
    createdAt: Date;
}

describe('formatChatDayLabel', () => {
    const now = new Date('2026-07-04T10:00:00+02:00');

    it('today date -> "Dzisiaj"', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-04T08:15:00+02:00'), now),
            'Dzisiaj',
        );
    });

    it('yesterday date -> "Wczoraj"', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-03T23:59:00+02:00'), now),
            'Wczoraj',
        );
    });

    it('older date -> full date in Polish', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-01T12:00:00+02:00'), now),
            '1 lipca 2026',
        );
    });
});

describe('formatChatTime', () => {
    it('formats the time as HH:mm', () => {
        assert.equal(
            formatChatTime(new Date('2026-07-04T14:05:00+02:00')),
            '14:05',
        );
    });
});

describe('groupChatMessagesByDay', () => {
    const now = new Date('2026-07-04T10:00:00+02:00');

    it('keeps the order and merges messages from the same day into one group', () => {
        const messages: TestMessage[] = [
            { id: 1, createdAt: new Date('2026-07-01T09:00:00+02:00') },
            { id: 2, createdAt: new Date('2026-07-01T10:00:00+02:00') },
            { id: 3, createdAt: new Date('2026-07-03T09:00:00+02:00') },
            { id: 4, createdAt: new Date('2026-07-04T09:00:00+02:00') },
        ];

        const groups = groupChatMessagesByDay(messages, now);

        assert.equal(groups.length, 3);
        assert.equal(groups[0]?.dayLabel, '1 lipca 2026');
        assert.deepEqual(
            groups[0]?.messages.map((m: TestMessage) => m.id),
            [1, 2],
        );
        assert.equal(groups[1]?.dayLabel, 'Wczoraj');
        assert.deepEqual(
            groups[1]?.messages.map((m: TestMessage) => m.id),
            [3],
        );
        assert.equal(groups[2]?.dayLabel, 'Dzisiaj');
        assert.deepEqual(
            groups[2]?.messages.map((m: TestMessage) => m.id),
            [4],
        );
    });

    it('empty message list yields an empty group list', () => {
        assert.deepEqual(groupChatMessagesByDay<TestMessage>([], now), []);
    });
});
