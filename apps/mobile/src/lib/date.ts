// Polish date-time formatting, e.g. "14.07.2026, 09:30". Hermes' Intl support is
// limited on RN, so format manually from the parsed Date instead of Intl.
// ponytail: local to mobile; share with web via libs/shared only if it drifts.
export function formatDateTime(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    const pad = (n: number) => String(n).padStart(2, '0');
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

    return `${day}.${month}.${date.getFullYear()}, ${time}`;
}
