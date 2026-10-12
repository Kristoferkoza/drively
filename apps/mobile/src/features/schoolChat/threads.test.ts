import { type ChatThread } from './api';
import { groupThreads, previewLine } from './threads';

const thread = (overrides: Partial<ChatThread> = {}): ChatThread => ({
    enrollmentUuid: 'course-1',
    studentName: 'Lena Kursantka',
    courseLabel: 'Standardowy',
    category: 'B',
    lastMessageBody: 'Czy jutro jazda jest aktualna?',
    lastMessageAt: '2026-07-29T10:00:00+02:00',
    lastMessageIsOwn: false,
    unreadCount: 1,
    awaitingReply: true,
    ...overrides,
});

describe('groupThreads', () => {
    it('puts everything the school owes a reply to on top', () => {
        // Sorted purely by time, the one unanswered question hides under ten
        // finished conversations.
        const groups = groupThreads([
            thread({
                enrollmentUuid: 'answered',
                lastMessageIsOwn: true,
                unreadCount: 0,
                awaitingReply: false,
                lastMessageAt: '2026-07-29T12:00:00+02:00',
            }),
            thread({
                enrollmentUuid: 'waiting',
                lastMessageAt: '2026-07-28T09:00:00+02:00',
            }),
        ]);

        expect(groups.waitingOnUs.map((item) => item.enrollmentUuid)).toEqual([
            'waiting',
        ]);
        expect(groups.answered.map((item) => item.enrollmentUuid)).toEqual([
            'answered',
        ]);
    });

    it('counts an opened thread whose last word was the learner as still owed', () => {
        // Somebody read it and did not answer. That is not a reply.
        const groups = groupThreads([
            thread({ unreadCount: 0, awaitingReply: true }),
        ]);

        expect(groups.waitingOnUs).toHaveLength(1);
    });

    it('does not owe a reply once a colleague answered, unread or not', () => {
        // The backend counts a colleague's reply as the school's; recomputing it
        // from `lastMessageIsOwn` kept such threads in the queue.
        const groups = groupThreads([
            thread({
                lastMessageIsOwn: false,
                unreadCount: 2,
                awaitingReply: false,
            }),
        ]);

        expect(groups.answered).toHaveLength(1);
    });

    it('reads newest first inside each group', () => {
        const groups = groupThreads([
            thread({
                enrollmentUuid: 'older',
                lastMessageAt: '2026-07-20T09:00:00+02:00',
            }),
            thread({
                enrollmentUuid: 'newer',
                lastMessageAt: '2026-07-29T09:00:00+02:00',
            }),
        ]);

        expect(groups.waitingOnUs.map((item) => item.enrollmentUuid)).toEqual([
            'newer',
            'older',
        ]);
    });
});

describe('previewLine', () => {
    it('marks our own last message so the row says whose turn it is', () => {
        expect(
            previewLine(
                thread({
                    lastMessageIsOwn: true,
                    lastMessageBody: 'Tak, jest.',
                }),
            ),
        ).toBe('Ty: Tak, jest.');
    });

    it('flattens a multi-line message into one row', () => {
        expect(
            previewLine(
                thread({ lastMessageBody: 'Dzień  dobry\n\nCzy jutro?' }),
            ),
        ).toBe('Dzień dobry Czy jutro?');
    });

    it('clips a long message instead of pushing the row off screen', () => {
        const preview = previewLine(
            thread({ lastMessageBody: 'a'.repeat(200) }),
        );

        expect(preview).toHaveLength(80);
        expect(preview.endsWith('…')).toBe(true);
    });

    it('says so when there is no message yet', () => {
        expect(previewLine(thread({ lastMessageBody: null }))).toBe(
            'Brak wiadomości',
        );
    });
});
