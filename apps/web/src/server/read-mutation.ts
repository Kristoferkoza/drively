import { parseApiErrorMessage } from '@/lib/api-errors';

/**
 * A refusal the person can do something about: the request was wrong, the rule
 * says no, or the thing is gone. The backend words all three, so they come back
 * as a message rather than an exception.
 */
const REFUSAL_STATUSES = new Set([400, 403, 404]);

interface ReadMutationOptions<TKey extends string, TValue> {
    /** The name the feature gives the record it just wrote. */
    key: TKey;
    parse: (raw: unknown) => TValue;
    /** Shown when the backend refuses without saying why. */
    fallbackMessage: string;
    /** Thrown for anything else, because the caller cannot fix it. */
    failureCode: string;
}

export type MutationResult<TKey extends string, TValue> = {
    [K in TKey]: TValue | null;
} & { errorMessage?: string };

/**
 * The tail every write in the feature modules repeats: a refusal becomes a
 * message next to a null record, a fault becomes an exception, and anything
 * else is parsed against the schema the feature validates its reads with.
 */
export const readMutation = async <TKey extends string, TValue>(
    response: Response,
    {
        key,
        parse,
        fallbackMessage,
        failureCode,
    }: ReadMutationOptions<TKey, TValue>,
): Promise<MutationResult<TKey, TValue>> => {
    // The key is a parameter, so the object has to be built dynamically and
    // named on the way out; the return type is what the call sites see.
    if (REFUSAL_STATUSES.has(response.status)) {
        return {
            [key]: null,
            errorMessage: await parseApiErrorMessage(response, fallbackMessage),
        } as MutationResult<TKey, TValue>;
    }

    if (!response.ok) throw new Error(failureCode);

    return {
        [key]: parse(await response.json()),
    } as MutationResult<TKey, TValue>;
};
