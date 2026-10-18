const pad = (n: number) => String(n).padStart(2, '0');

const WARSAW_STANDARD_OFFSET_MINUTES = 60;
const WARSAW_SUMMER_OFFSET_MINUTES = 120;
const MINUTE_MS = 60_000;

// Wall-clock fields in `Europe/Warsaw`, whatever the device says. Computed
// arithmetically rather than with `Intl`, because this app avoids ICU on Hermes.
// ponytail: the EU summer-time rule below is hard-coded since 1996.
function warsawOffsetMinutes(instant: Date): number {
    const year = instant.getUTCFullYear();
    // Summer time runs from the last Sunday of March at 01:00 UTC to the last
    // Sunday of October at 01:00 UTC.
    const start = lastSundayAtOneUtc(year, 2);
    const end = lastSundayAtOneUtc(year, 9);
    const time = instant.getTime();
    return time >= start && time < end
        ? WARSAW_SUMMER_OFFSET_MINUTES
        : WARSAW_STANDARD_OFFSET_MINUTES;
}

function lastSundayAtOneUtc(year: number, monthIndex: number): number {
    // Day 0 of the next month is the last day of this one.
    const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0));
    const lastSunday = lastDay.getUTCDate() - lastDay.getUTCDay();
    return Date.UTC(year, monthIndex, lastSunday, 1);
}

export function warsawParts(instant: Date) {
    const shifted = new Date(
        instant.getTime() + warsawOffsetMinutes(instant) * MINUTE_MS,
    );
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
        hours: shifted.getUTCHours(),
        minutes: shifted.getUTCMinutes(),
        weekday: shifted.getUTCDay(),
    };
}

// A stored instant sometimes has to come back as form fields rather than display
// text: an exam slot read off a WORD printout is Warsaw wall-clock, and editing it
// on a phone set to another zone must not move it.
export function toWarsawISODate(instant: Date): string {
    const { year, month, day } = warsawParts(instant);
    return `${year}-${pad(month)}-${pad(day)}`;
}

export function toWarsawClockTime(instant: Date): string {
    const { hours, minutes } = warsawParts(instant);
    return `${pad(hours)}:${pad(minutes)}`;
}

// Polish date-time formatting, e.g. "14.07.2026, 09:30", in the school's
// timezone rather than the device's.
// ponytail: local to mobile; share with web via libs/shared only if it drifts.
export function formatDateTime(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    const { year, month, day, hours, minutes } = warsawParts(date);
    return `${pad(day)}.${pad(month)}.${year}, ${pad(hours)}:${pad(minutes)}`;
}

// These two read the device calendar on purpose, as the inverse of the field's own
// parse: the native picker renders on the device clock, so a value read back in
// Warsaw time would show one hour on the wheel and send another.

// "YYYY-MM-DD" for a Date, built from calendar fields (no toISOString) so it
// never drifts a day across the timezone boundary.
export function toISODate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate(),
    )}`;
}

// String compare of `YYYY-MM-DD` is timezone-safe: parsing to `Date` first is how a
// paper expires a day early for somebody in another zone.
export function isValidityExpired(iso: string | null, today: Date): boolean {
    if (!iso) return false;
    return iso.slice(0, 10) < toISODate(today);
}

// "HH:MM" for a Date, the clock format every picker and form sends back.
export function toClockTime(date: Date): string {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Date-only, e.g. "15.01.2026". Reformats the string parts directly (no Date)
// so a "YYYY-MM-DD" value never drifts a day across the timezone boundary.
export function formatDate(iso: string): string {
    const [year, month, day] = iso.slice(0, 10).split('-');
    return day && month && year ? `${day}.${month}.${year}` : '';
}

// Elapsed/remaining time as mm:ss (e.g. 1499 -> "24:59"). Used by exam history
// and the exam countdown clock.
export function formatDuration(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

const WEEKDAYS_PL = [
    'niedziela',
    'poniedziałek',
    'wtorek',
    'środa',
    'czwartek',
    'piątek',
    'sobota',
];

// Weekday plus date for an agenda header. `getDay()` is not safe here: a phone set
// to UTC-5 reads a date parsed at UTC midnight as the previous evening and names
// the wrong weekday.
export function formatDayHeader(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return formatDate(iso);
    return `${WEEKDAYS_PL[warsawParts(date).weekday]}, ${formatDate(iso)}`;
}

const WEEKDAYS_SHORT_PL = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];

/** "śr" for a day strip, read in Warsaw for the same reason as `formatDayHeader`. */
export function formatShortWeekday(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return WEEKDAYS_SHORT_PL[warsawParts(date).weekday] ?? '';
}

// Today and tomorrow get their own word, so the reader does not have to work
// out whether "poniedziałek, 01.09.2026" is today.
export function dayHeading(
    iso: string,
    today: string,
    tomorrow: string,
): string {
    if (iso === today) return `Dziś, ${formatDate(iso)}`;
    if (iso === tomorrow) return `Jutro, ${formatDate(iso)}`;
    return formatDayHeader(iso);
}

/** "29.08": the year is noise inside a window of a week or two. */
export function shortDate(iso: string): string {
    const [, month, day] = iso.split('-');
    return `${day}.${month}`;
}
