import { plural } from '@/lib/plural';

// Read like apps/web/src/lib/api-errors.ts reads them, a rule held in both apps by
// scripts/claude/validate-api-error-parity.mjs: the keys that carry the sentence,
// in this order, and the rate limit's own sentence.
const ERROR_BODY_KEYS = [
    'detail',
    'message',
    'fields',
    'nonFieldErrors',
    'conflicts',
] as const;

export const TOO_MANY_REQUESTS_STATUS = 429;
const TOO_MANY_REQUESTS_MESSAGE = 'Za dużo zapytań w krótkim czasie.';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

const collectStrings = (value: unknown): string[] => {
    if (typeof value === 'string') return value ? [value] : [];
    if (Array.isArray(value)) return value.flatMap(collectStrings);
    if (isRecord(value)) return Object.values(value).flatMap(collectStrings);
    return [];
};

// A conflict entry is `{field, message}` and only the message is for the reader.
const collectConflictMessages = (conflicts: unknown[]): string[] =>
    conflicts.flatMap((conflict) =>
        isRecord(conflict)
            ? collectStrings(conflict.message ?? conflict.detail)
            : collectStrings(conflict),
    );

/** Every sentence a refusal body carries; `codes` is for branching, never shown. */
export function apiErrorMessages(data: unknown): string[] {
    if (!isRecord(data)) return collectStrings(data);

    const entries = new Map(Object.entries(data));
    for (const key of ERROR_BODY_KEYS) {
        const value = entries.get(key);
        if (value === null || value === undefined) continue;
        return key === 'conflicts' && Array.isArray(value)
            ? collectConflictMessages(value)
            : collectStrings(value);
    }

    return collectStrings(
        Object.fromEntries(
            Object.entries(data).filter(([key]) => key !== 'codes'),
        ),
    );
}

/** Every code a refusal carries under `codes`, whatever shape the body took. */
export function apiErrorCodes(data: unknown): string[] {
    return isRecord(data) ? collectStrings(data.codes) : [];
}

// Rounded up: 61 seconds shown as one minute sends the reader back too early.
export function describeWait(seconds: number | null): string {
    if (seconds === null || seconds <= 0) return 'Spróbuj ponownie za chwilę.';
    if (seconds < 60) {
        return `Spróbuj ponownie za ${seconds} ${plural(seconds, 'sekundę', 'sekundy', 'sekund')}.`;
    }
    const minutes = Math.ceil(seconds / 60);
    if (minutes < 60) {
        return `Spróbuj ponownie za ${minutes} ${plural(minutes, 'minutę', 'minuty', 'minut')}.`;
    }
    const hours = Math.ceil(minutes / 60);
    return `Spróbuj ponownie za ${hours} ${plural(hours, 'godzinę', 'godziny', 'godzin')}.`;
}

/** DRF's own throttle text is half English and counts in seconds, so it is replaced. */
export function tooManyRequestsMessage(retryAfter: string | null): string {
    const seconds = retryAfter ? Number.parseInt(retryAfter, 10) : Number.NaN;
    return `${TOO_MANY_REQUESTS_MESSAGE} ${describeWait(
        Number.isFinite(seconds) && seconds >= 0 ? seconds : null,
    )}`;
}

/** The sentence to show for a refusal: the rate limit's own, else the body's. */
export function refusalText(error: {
    status: number;
    message: string;
    data: unknown;
}): string | null {
    if (error.status === TOO_MANY_REQUESTS_STATUS) return error.message;
    return apiErrorMessages(error.data).join(' ') || null;
}
