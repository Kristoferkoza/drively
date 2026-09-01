import {
    buildTranscript,
    describeTranscriptTruncation,
    type TranscriptRow,
} from '@/lib/chatTranscript';

// The helper asks for a uuid and an instant and nothing else, so the fixture
// carries a field neither of them is, to prove the caller's own type survives
// onto the rows. The learner's thread needs `isOwn` there; the school's side of
// the same conversation does not have it.
type Message = { uuid: string; createdAt: string; isOwn: boolean };

const message = (uuid: string, createdAt: string): Message => ({
    uuid,
    createdAt,
    isOwn: false,
});

// Day rows in brackets, message rows by key: one readable line per assertion.
const outline = (rows: TranscriptRow<Message>[]) =>
    rows.map((row) => (row.kind === 'day' ? `[${row.label}]` : row.key));

describe('buildTranscript', () => {
    it('orders rows so an inverted list draws a day above its messages', () => {
        // Index 0 is drawn at the bottom, so the array runs newest first and a
        // heading follows the messages it introduces. Reading the result
        // backwards gives the screen: [Wczoraj], a, [Dziś], b, c.
        const rows = buildTranscript(
            [
                message('b', '2026-07-27T09:00:00Z'),
                message('a', '2026-07-26T20:00:00Z'),
                message('c', '2026-07-27T11:30:00Z'),
            ],
            new Date('2026-07-27T18:00:00Z'),
        );

        expect(outline(rows)).toEqual(['c', 'b', '[Dziś]', 'a', '[Wczoraj]']);
    });

    it('reads the clock in Warsaw, not on the device', () => {
        const rows = buildTranscript(
            [message('a', '2026-07-29T08:00:00Z')],
            new Date('2026-07-29T09:00:00Z'),
        );

        expect(rows[0]).toMatchObject({ kind: 'message', time: '10:00' });
    });

    it('names an older day by weekday and date', () => {
        const rows = buildTranscript(
            [message('a', '2026-07-27T09:00:00Z')],
            new Date('2026-08-02T09:00:00Z'),
        );

        expect(outline(rows)).toEqual(['a', '[poniedziałek, 27.07.2026]']);
    });

    it('keeps Wczoraj on the evening the clocks go back', () => {
        // 23:30 Warsaw on the last Sunday of October. Twenty-four UTC hours
        // back from there is 00:30 on the same Warsaw day, so a timestamp-based
        // "yesterday" equals today and this message loses its heading.
        const rows = buildTranscript(
            [message('a', '2026-10-24T12:00:00Z')],
            new Date('2026-10-25T22:30:00Z'),
        );

        expect(outline(rows)).toEqual(['a', '[Wczoraj]']);
    });

    it('returns no rows for a conversation with no messages', () => {
        const rows = buildTranscript([], new Date('2026-07-27T18:00:00Z'));

        expect(rows).toEqual([]);
    });

    it("keeps the caller's own message type on the row", () => {
        // Without this the two chat screens would need a lookup keyed by uuid
        // to get back the fields the helper never asked about.
        const rows = buildTranscript(
            [{ ...message('a', '2026-07-27T09:00:00Z'), isOwn: true }],
            new Date('2026-07-27T18:00:00Z'),
        );
        const row = rows[0];

        expect(row.kind).toBe('message');
        if (row.kind === 'message') expect(row.message.isOwn).toBe(true);
    });
});

describe('describeTranscriptTruncation', () => {
    it('says nothing while the whole thread fits in one page', () => {
        expect(describeTranscriptTruncation(0)).toBeNull();
        expect(describeTranscriptTruncation(199)).toBeNull();
    });

    it('names the window, not a total the server never sent', () => {
        expect(describeTranscriptTruncation(200)).toBe(
            'Widoczne są ostatnie 200 wiadomości tej rozmowy.',
        );
    });
});
