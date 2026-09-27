import { dashboardRoutes, publicRoutes } from '@/lib/routes';
import { pluralizePl } from '@/utils/pluralize-pl';

/** Client-reachable code imports this, and the server helper is marked `server-only`. */
export const TOO_MANY_REQUESTS_STATUS = 429;

// Its own module because a Next page may export only the default and a fixed set
// of route fields. Rounding is deliberately up: 61 seconds shown as one minute
// sends the reader back a second too early.
export const describeWait = (seconds: number | null): string => {
    if (seconds === null || seconds <= 0) return 'Spróbuj ponownie za chwilę.';

    if (seconds < 60) {
        const form = pluralizePl(seconds, {
            one: 'sekundę',
            few: 'sekundy',
            many: 'sekund',
        });
        return `Spróbuj ponownie za ${seconds} ${form}.`;
    }

    const minutes = Math.ceil(seconds / 60);
    if (minutes < 60) {
        const form = pluralizePl(minutes, {
            one: 'minutę',
            few: 'minuty',
            many: 'minut',
        });
        return `Spróbuj ponownie za ${minutes} ${form}.`;
    }

    const hours = Math.ceil(minutes / 60);
    const form = pluralizePl(hours, {
        one: 'godzinę',
        few: 'godziny',
        many: 'godzin',
    });
    return `Spróbuj ponownie za ${hours} ${form}.`;
};

/** Reads the `za` query parameter, ignoring anything that is not a count of seconds. */
export const parseWaitSeconds = (raw: string | undefined): number | null => {
    if (!raw) return null;
    const seconds = Number.parseInt(raw, 10);
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
};

// Only a path on this site, or the notice screen would be an open redirect.
const isSafeReturnPath = (raw: string | undefined): raw is string =>
    typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//');

/** The page the limit interrupted, else the panel for a session and the public home for a guest. */
export const resolveReturnPath = (
    raw: string | undefined,
    signedIn: boolean,
): string => {
    if (isSafeReturnPath(raw)) return raw;
    return signedIn
        ? dashboardRoutes.home.format()
        : publicRoutes.home.format();
};
