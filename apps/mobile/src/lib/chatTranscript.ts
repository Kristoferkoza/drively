import { formatDayHeader, toWarsawClockTime, toWarsawISODate } from './date';

/**
 * The least a message has to be for this module to place it in a transcript.
 *
 * Deliberately a constraint rather than an import: the learner's thread and the
 * school's side of it are validated by two different schemas, and grouping only
 * ever needs the identity and the instant. Keeping the caller's own type on the
 * rows is what lets each screen read the fields its own payload actually has.
 */
type TranscriptMessage = { uuid: string; createdAt: string };

export type TranscriptRow<TMessage extends TranscriptMessage> =
    | { kind: 'day'; key: string; label: string }
    | { kind: 'message'; key: string; message: TMessage; time: string };

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The calendar day before `isoDay`.
 *
 * Arithmetic on the day fields, not on an instant: subtracting a day from a
 * timestamp removes 24 UTC hours, which is 23 Warsaw hours across the October
 * fall-back. Between 23:00 and midnight on that one Sunday, "yesterday" came
 * out as today and the previous day's messages lost their heading.
 */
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

/**
 * Messages grouped into days, ready for an inverted list.
 *
 * `now` is a parameter rather than a call to the clock, so the caller reads it
 * once for the whole render (every heading then agrees about which day is
 * "Dziś") and a test can pin it.
 *
 * The rows are built oldest first, each day heading pushed before the first
 * message of its day, and the whole array is then reversed. An inverted
 * FlatList draws index 0 at the bottom, so reversing flips the drawing order
 * back: on screen a heading still stands above its own messages, and the view
 * opens on the newest message rather than on the oldest.
 */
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

/**
 * The most messages a chat endpoint will ever return: the backend's own
 * `COURSE_CHAT_HISTORY_LIMIT`, applied in `get_course_chat_payload`, which
 * builds both the learner's thread and the school's side of it.
 *
 * It sends the newest 200 and no total, so a full page means only "there may be
 * older messages". The number that arrives is the page cap, never the length of
 * the conversation, and nothing on the client can turn one into the other.
 */
const CHAT_HISTORY_LIMIT = 200;

/**
 * What the top of the transcript says when the history is capped, or nothing.
 *
 * Deliberately not `describeListTruncation` from `./listPage`: that one names
 * how many rows are hidden and sends the reader to the school panel. This
 * endpoint sends no total, and both sides read the same capped payload, so the
 * only honest sentence is the size of the window itself. Returns null rather
 * than an empty string, for the same reason the shared helper does: a blank
 * line above a complete thread reads as something that failed to load.
 */
export function describeTranscriptTruncation(shown: number): string | null {
    if (shown < CHAT_HISTORY_LIMIT) return null;
    return `Widoczne są ostatnie ${CHAT_HISTORY_LIMIT} wiadomości tej rozmowy.`;
}
