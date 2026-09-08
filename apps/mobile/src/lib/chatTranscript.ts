import { formatDayHeader, toWarsawClockTime, toWarsawISODate } from './date';

// Deliberately a constraint rather than an import: the learner's thread and the
// school's side of it are validated by two different schemas, and grouping only
// ever needs the identity and the instant. Keeping the caller's own type on the
// rows is what lets each screen read the fields its payload actually has.
type TranscriptMessage = { uuid: string; createdAt: string };

export type TranscriptRow<TMessage extends TranscriptMessage> =
    | { kind: 'day'; key: string; label: string }
    | { kind: 'message'; key: string; message: TMessage; time: string };

const pad = (n: number) => String(n).padStart(2, '0');

// Arithmetic on the day fields, not on an instant: subtracting a day from a
// timestamp removes 24 UTC hours, which is 23 Warsaw hours across the October
// fall-back, so "yesterday" came out as today for one hour on one Sunday.
function previousDay(isoDay: string): string {
    const year = Number(isoDay.slice(0, 4));
    const month = Number(isoDay.slice(5, 7));
    const day = Number(isoDay.slice(8, 10));
    const previous = new Date(Date.UTC(year, month - 1, day - 1));
    return [
        previous.getUTCFullYear(),
        pad(previous.getUTCMonth() + 1),
        pad(previous.getUTCDate()),
    ].join('-');
}

/** The day heading: the two recent days by name, everything older by date. */
function describeDay(isoDay: string, today: string): string {
    if (isoDay === today) return 'Dziś';
    if (isoDay === previousDay(today)) return 'Wczoraj';
    return formatDayHeader(isoDay);
}

// `now` is a parameter rather than a call to the clock, so the caller reads it
// once for the whole render and every heading agrees which day is today. The
// rows are built oldest first and the whole array is then reversed, because an
// inverted FlatList draws index 0 at the bottom: a heading still stands above
// its own messages, and the view opens on the newest one.
export function buildTranscript<TMessage extends TranscriptMessage>(
    messages: readonly TMessage[],
    now: Date,
): TranscriptRow<TMessage>[] {
    const today = toWarsawISODate(now);
    const rows: TranscriptRow<TMessage>[] = [];
    let currentDay = '';

    const oldestFirst = [...messages].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
    );

    for (const message of oldestFirst) {
        const sent = new Date(message.createdAt);
        const day = toWarsawISODate(sent);

        if (day !== currentDay) {
            currentDay = day;
            rows.push({
                kind: 'day',
                key: `day-${day}`,
                label: describeDay(day, today),
            });
        }

        rows.push({
            kind: 'message',
            key: message.uuid,
            message,
            time: toWarsawClockTime(sent),
        });
    }

    return rows.reverse();
}

// The backend's own `COURSE_CHAT_HISTORY_LIMIT`, applied in
// `get_course_chat_payload`, which builds both sides of the thread. It sends
// the newest 200 and no total, so a full page means only that there may be
// older messages: the number that arrives is the page cap, never the length of
// the conversation.
const CHAT_HISTORY_LIMIT = 200;

// Deliberately not `describeListTruncation` from `./listPage`: that one names
// how many rows are hidden and sends the reader to the school panel. This
// endpoint sends no total, so the only honest sentence is the size of the
// window. Returns null rather than an empty string, because a blank line above
// a complete thread reads as something that failed to load.
export function describeTranscriptTruncation(shown: number): string | null {
    if (shown < CHAT_HISTORY_LIMIT) return null;
    return `Widoczne są ostatnie ${CHAT_HISTORY_LIMIT} wiadomości tej rozmowy.`;
}
