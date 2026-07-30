const pad = (n: number) => String(n).padStart(2, '0');

// Polish date-time formatting, e.g. "14.07.2026, 09:30". Hermes' Intl support is
// limited on RN, so format manually from the parsed Date instead of Intl.
// ponytail: local to mobile; share with web via libs/shared only if it drifts.
export function formatDateTime(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

    return `${day}.${month}.${date.getFullYear()}, ${time}`;
}

// Local "YYYY-MM-DD" for a Date, built from local calendar fields (no
// toISOString) so it never drifts a day across the timezone boundary.
export function toISODate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate(),
    )}`;
}

// Local "HH:MM" for a Date, the clock format every picker and form sends back.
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
// Poland is UTC+1/+2, so a "YYYY-MM-DD" parsed at UTC midnight stays on the same
// local calendar day -> getDay() is correct without an explicit timezone.
export function formatDayHeader(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return formatDate(iso);
    return `${WEEKDAYS_PL[date.getDay()]}, ${formatDate(iso)}`;
}
