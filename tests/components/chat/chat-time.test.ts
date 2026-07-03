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

    it('dzisiejsza data -> "Dzisiaj"', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-04T08:15:00+02:00'), now),
            'Dzisiaj',
        );
    });

    it('wczorajsza data -> "Wczoraj"', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-03T23:59:00+02:00'), now),
            'Wczoraj',
        );
    });

    it('starsza data -> pelna data po polsku', () => {
        assert.equal(
            formatChatDayLabel(new Date('2026-07-01T12:00:00+02:00'), now),
            '1 lipca 2026',
        );
    });
});

describe('formatChatTime', () => {
    it('formatuje godzine jako HH:mm', () => {
        assert.equal(
            formatChatTime(new Date('2026-07-04T14:05:00+02:00')),
            '14:05',
        );
    });
});

describe('groupChatMessagesByDay', () => {
    const now = new Date('2026-07-04T10:00:00+02:00');

    it('zachowuje kolejnosc i sklada wiadomosci z tego samego dnia w jedna grupe', () => {
        const messages: TestMessage[] = [
            { id: 1, createdAt: new Date('2026-07-01T09:00:00+02:00') },
            { id: 2, createdAt: new Date('2026-07-01T10:00:00+02:00') },
            { id: 3, createdAt: new Date('2026-07-03T09:00:00+02:00') },
            { id: 4, createdAt: new Date('2026-07-04T09:00:00+02:00') },
        ];

        const groups = groupChatMessagesByDay(messages, now);

        assert.equal(groups.length, 3);
        assert.equal(groups[0].dayLabel, '1 lipca 2026');
        assert.deepEqual(
            groups[0].messages.map((m: TestMessage) => m.id),
            [1, 2],
        );
        assert.equal(groups[1].dayLabel, 'Wczoraj');
        assert.deepEqual(
            groups[1].messages.map((m: TestMessage) => m.id),
            [3],
        );
        assert.equal(groups[2].dayLabel, 'Dzisiaj');
        assert.deepEqual(
            groups[2].messages.map((m: TestMessage) => m.id),
            [4],
        );
    });

    it('pusta lista wiadomosci daje pusta liste grup', () => {
        assert.deepEqual(groupChatMessagesByDay<TestMessage>([], now), []);
    });
});
