const pad = (n: number) => String(n).padStart(2, '0');

const WARSAW_STANDARD_OFFSET_MINUTES = 60;
const WARSAW_SUMMER_OFFSET_MINUTES = 120;
const MINUTE_MS = 60_000;

/**
 * Wall-clock fields of an instant in `Europe/Warsaw`, whatever the device says.
 *
 * A lesson at `08:00+02:00` was shown as `06:00` on a phone set to UTC, because
 * every formatter here read the device calendar. The hour on the phone has to be
 * the school's hour: the learner is standing outside the school, not inside
 * their own timezone (L26-MOB-B01).
 *
 * Computed arithmetically rather than with `Intl.DateTimeFormat`, because this
 * app deliberately avoids ICU on Hermes (see `plural.ts` for the same call) and
 * because a Node-based test would pass on an `Intl` a device may not ship. The
 * cost is the rule below rather than the tz database.
 *
 * ponytail: the EU summer-time rule is hard-coded. It has been stable since
 * 1996, and the abolition the EU keeps discussing would need this function
 * changed - which is why the rule sits in one place with a name.
 */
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

/**
 * The instant (epoch ms) of a `Europe/Warsaw` wall-clock moment: the inverse of
 * `warsawParts`. The backend sends lesson times as Warsaw wall-clock parts, so a
 * countdown to one has to anchor them to Warsaw, not to the device clock. On a
 * phone set to another zone `new Date(y, m, d, h, min)` would be off by the whole
 * offset, mis-timing the cancellation window (L26-MOB-B01).
 */
export function warsawWallClockToInstant(
    year: number,
    month: number,
    day: number,
    hours: number,
    minutes: number,
): number {
    const utcGuess = Date.UTC(year, month - 1, day, hours, minutes);
    // Warsaw = UTC + offset, so the instant is the guess pulled back by it.
    return utcGuess - warsawOffsetMinutes(new Date(utcGuess)) * MINUTE_MS;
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

// The next two are the school-time counterparts of `toISODate` / `toClockTime`
// below. They exist because a stored instant sometimes has to come back as form
// fields rather than as display text: an exam slot the learner read off a WORD
// printout is a Warsaw wall-clock time, and editing it on a phone set to another
// zone must not move it (L26-HYG-14).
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

// The next two read the *device* calendar on purpose, and that is not the bug
// L26-MOB-B01 fixed. They are the inverse of `DateTimeField`'s `parse`: the
// native picker renders on the device clock, so a value read back in Warsaw time
// would show the user one hour on the wheel and send another. Everything that
// formats an instant *from the server* goes through `warsawParts`; these two
// round-trip what the user just touched.

// "YYYY-MM-DD" for a Date, built from calendar fields (no toISOString) so it
// never drifts a day across the timezone boundary.
export function toISODate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate(),
    )}`;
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

// Weekday + date for an agenda section header, e.g. "czwartek, 15.01.2026".
// The old comment here claimed `getDay()` was safe because Poland is UTC+1/+2.
// That reasoning only held for a device already east of UTC: a phone set to
// UTC-5 reads a date parsed at UTC midnight as the previous evening and names
// the wrong weekday (L26-MOB-B01).
export function formatDayHeader(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return formatDate(iso);
    return `${WEEKDAYS_PL[warsawParts(date).weekday]}, ${formatDate(iso)}`;
}
