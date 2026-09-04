import { pluralizePl } from '@/utils/pluralizePl';

/**
 * Kept here rather than next to the server helper: this module is imported by
 * client-reachable code too, and the server one is marked `server-only`.
 */
export const TOO_MANY_REQUESTS_STATUS = 429;

/**
 * Turns the seconds a throttled response reported into a Polish sentence.
 *
 * Its own module because a Next page may only export the default and a fixed set
 * of route fields, so a helper exported for a test cannot live next to the page
 * that uses it.
 *
 * Rounding is deliberately up. A wait of 61 seconds shown as "za 1 minutę" sends
 * the reader back one second too early, and the retry then fails for the same
 * reason as the first attempt - which reads as the product lying twice.
 */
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

/**
 * Whether a return path may be followed.
 *
 * Only a path on this site. Without this the notice screen would be an open
 * redirect: anything could send a user to /limit-zapytan?wroc=https://evil.example
 * and the button would carry them off the product.
 */
export const isSafeReturnPath = (raw: string | undefined): raw is string =>
    typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//');
