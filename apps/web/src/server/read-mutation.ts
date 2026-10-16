import { parseApiErrorResponse } from '@/lib/api-errors';

/** A refusal the person can act on: the backend words all three, so they come back as a message. */
const DEFAULT_REFUSAL_STATUSES: readonly number[] = [400, 403, 404];

/** The session ended mid-write (signed out in another tab); the action sends the person to sign in again. */
export class SessionExpiredError extends Error {
    constructor() {
        super('SESSION_EXPIRED');
    }
}

interface ReadMutationOptions<TKey extends string, TValue> {
    /** The name the feature gives the record it just wrote. */
    key: TKey;
    /** Omitted for a write that answers with no body: the record is then `true`. */
    parse?: (raw: unknown) => TValue;
    /** Shown when the backend refuses without saying why. */
    fallbackMessage: string;
    /** Thrown for anything else, because the caller cannot fix it. */
    failureCode: string;
    /** Statuses answered with a message instead of thrown, for a write that also refuses with, say, 409. */
    refusalStatuses?: readonly number[];
}

export type MutationResult<TKey extends string, TValue = true> = {
    [K in TKey]: TValue | null;
} & {
    errorMessage?: string;
    /** The refusal's body, for a caller that maps field errors or reads an extra field. */
    errorBody?: unknown;
    status: number;
};

/** The tail every write repeats: a refusal becomes a message, a fault an exception. */
export const readMutation = async <TKey extends string, TValue = true>(
    response: Response,
    {
        key,
        parse,
        fallbackMessage,
        failureCode,
        refusalStatuses = DEFAULT_REFUSAL_STATUSES,
    }: ReadMutationOptions<TKey, TValue>,
): Promise<MutationResult<TKey, TValue>> => {
    const { status } = response;

    if (status === 401) throw new SessionExpiredError();

    // The key is a parameter, so the object has to be built dynamically and
    // named on the way out; the return type is what the call sites see.
    if (refusalStatuses.includes(status)) {
        const error = await parseApiErrorResponse(response, fallbackMessage);
        return {
            [key]: null,
            status,
            errorMessage: error.message,
            errorBody: error.raw,
        } as MutationResult<TKey, TValue>;
    }

    if (!response.ok) throw new Error(failureCode);

    return {
        [key]: parse ? parse(await response.json()) : true,
        status,
    } as MutationResult<TKey, TValue>;
};
