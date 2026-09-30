import {
    TOO_MANY_REQUESTS_STATUS,
    describeWait,
    parseWaitSeconds,
} from './rate-limit-copy';

export interface ParsedApiErrorResponse {
    status: number;
    message: string;
    messages: string[];
    /** The machine-readable twin of the body, flattened: branch on it, show the message. */
    codes: string[];
    raw: unknown;
}

export class ApiResponseError extends Error {
    readonly status: number;
    readonly error: ParsedApiErrorResponse;

    constructor(error: ParsedApiErrorResponse) {
        super(error.message);
        this.name = 'ApiResponseError';
        this.status = error.status;
        this.error = error;
    }
}

export const isApiResponseError = (error: unknown): error is ApiResponseError =>
    error instanceof ApiResponseError;

type FieldErrorMap<TField extends string> = Partial<Record<string, TField>>;
type FieldErrors<TField extends string> = Partial<Record<TField, string>>;
type FieldMapEntry<TField extends string> = [string, TField];

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

const readJsonSafely = async (response: Response): Promise<unknown> => {
    try {
        return (await response.json()) as unknown;
    } catch {
        return null;
    }
};

const collectStringMessages = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(collectStringMessages);
    if (isRecord(value))
        return Object.values(value).flatMap(collectStringMessages);

    return [];
};

/** Only the message is for the user: `collectStringMessages` would also collect the `field` value. */
const collectConflictMessages = (conflicts: unknown): string[] => {
    if (!Array.isArray(conflicts)) return [];

    return conflicts.flatMap((conflict) => {
        if (typeof conflict === 'string') return [conflict];
        if (!isRecord(conflict)) return [];

        return collectStringMessages(conflict.message ?? conflict.detail);
    });
};

// The codes twin is for branching, never for the sentence the user reads.
const withoutCodes = (raw: Record<string, unknown>): Record<string, unknown> =>
    Object.fromEntries(Object.entries(raw).filter(([key]) => key !== 'codes'));

// The keys a refusal carries its sentence under, first present wins. The mobile
// app reads the same keys in the same order (validate-api-error-parity.mjs).
const ERROR_BODY_KEYS = [
    'detail',
    'message',
    'fields',
    'nonFieldErrors',
    'conflicts',
] as const;

const TOO_MANY_REQUESTS_MESSAGE = 'Za dużo zapytań w krótkim czasie.';

const getPrimaryErrorSource = (raw: unknown): unknown => {
    if (!isRecord(raw)) return raw;

    const entries = new Map(Object.entries(raw));
    for (const key of ERROR_BODY_KEYS) {
        const value = entries.get(key);
        if (value !== null && value !== undefined) return value;
    }

    return withoutCodes(raw);
};

/** Every code a refusal carries under `codes`, whatever shape the body took. */
export const collectApiErrorCodes = (raw: unknown): string[] =>
    isRecord(raw) ? collectStringMessages(raw.codes) : [];

/** Every sentence a refusal body carries, in the backend's three shapes (see docs/development/api.md). */
export const collectApiErrorMessages = (raw: unknown): string[] => {
    const primarySource = getPrimaryErrorSource(raw);
    return isRecord(raw) && primarySource === raw.conflicts
        ? collectConflictMessages(primarySource)
        : collectStringMessages(primarySource);
};

export const parseApiErrorResponse = async (
    response: Response,
    fallback: string,
): Promise<ParsedApiErrorResponse> => {
    const raw = await readJsonSafely(response);

    // A throttled write is the one status whose own wording must not reach the
    // user: DRF answers half in Polish, half in English, counted in seconds nobody
    // wants to divide by 3600. The wait comes from `Retry-After`.
    if (response.status === TOO_MANY_REQUESTS_STATUS) {
        const message = `${TOO_MANY_REQUESTS_MESSAGE} ${describeWait(
            parseWaitSeconds(response.headers.get('retry-after') ?? undefined),
        )}`;
        return {
            status: response.status,
            message,
            messages: [message],
            codes: [],
            raw,
        };
    }

    const messages = collectApiErrorMessages(raw);

    return {
        status: response.status,
        message: messages.length > 0 ? messages.join(' ') : fallback,
        messages,
        codes: collectApiErrorCodes(raw),
        raw,
    };
};

export const parseApiErrorMessage = async (
    response: Response,
    fallback: string,
): Promise<string> => {
    const error = await parseApiErrorResponse(response, fallback);
    return error.message;
};

// A success answered with `{ detail }` carries the backend's own sentence; the
// fallback covers an empty or unreadable body.
export const parseApiSuccessMessage = async (
    response: Response,
    fallback: string,
): Promise<string> => {
    const raw: unknown = await response.json().catch(() => null);
    return isRecord(raw) && typeof raw.detail === 'string'
        ? raw.detail
        : fallback;
};

// Mutation clients report `message?: string` and let the action supply the Polish
// fallback, so no message has to stay undefined. Reading `body.detail` by hand
// drops every field-keyed DRF validation error.
export const parseApiErrorMessageOrUndefined = async (
    response: Response,
): Promise<string | undefined> => {
    const { message } = await parseApiErrorResponse(response, '');
    return message || undefined;
};

export const throwApiErrorResponse = async (
    response: Response,
    fallback: string,
): Promise<never> => {
    const error = await parseApiErrorResponse(response, fallback);
    throw new ApiResponseError(error);
};

export const parseApiErrorMessageFromUnknown = async (
    error: unknown,
    fallback: string,
): Promise<string> => {
    if (isApiResponseError(error)) return error.message;
    if (error instanceof Response) {
        return await parseApiErrorMessage(error, fallback);
    }

    return fallback;
};

const getFieldMapEntries = <TField extends string>(
    fieldMap?: FieldErrorMap<TField>,
): FieldMapEntry<TField>[] => {
    if (!fieldMap) return [];
    return Object.entries(fieldMap).filter(
        (entry): entry is FieldMapEntry<TField> => typeof entry[1] === 'string',
    );
};

const getMappedFieldName = <TField extends string>(
    rawField: string,
    fieldMapEntries: FieldMapEntry<TField>[],
    hasFieldMap: boolean,
): TField | null => {
    const mappedEntry = fieldMapEntries.find(
        ([sourceField]) => sourceField === rawField,
    );
    if (mappedEntry) return mappedEntry[1];

    if (!hasFieldMap) return rawField as TField;
    return null;
};

const addFieldError = <TField extends string>(
    fieldErrors: Map<TField, string>,
    rawField: string,
    value: unknown,
    fieldMapEntries: FieldMapEntry<TField>[],
    hasFieldMap: boolean,
) => {
    const fieldName = getMappedFieldName(
        rawField,
        fieldMapEntries,
        hasFieldMap,
    );
    if (!fieldName) return;

    const message = collectStringMessages(value).join(' ');
    if (!message) return;

    fieldErrors.set(fieldName, message);
};

const addFieldErrorContainer = <TField extends string>(
    fieldErrors: Map<TField, string>,
    container: unknown,
    fieldMapEntries: FieldMapEntry<TField>[],
    hasFieldMap: boolean,
) => {
    if (!isRecord(container)) return;

    Object.entries(container).forEach(([field, value]) => {
        addFieldError(fieldErrors, field, value, fieldMapEntries, hasFieldMap);
    });
};

const addConflictFieldErrors = <TField extends string>(
    fieldErrors: Map<TField, string>,
    conflicts: unknown,
    fieldMapEntries: FieldMapEntry<TField>[],
    hasFieldMap: boolean,
) => {
    if (!Array.isArray(conflicts)) return;

    conflicts.forEach((conflict) => {
        if (!isRecord(conflict)) return;

        const field = conflict.field;
        if (typeof field !== 'string') return;

        addFieldError(
            fieldErrors,
            field,
            conflict.message ?? conflict.detail,
            fieldMapEntries,
            hasFieldMap,
        );
    });
};

// A DRF validation body keys its field errors at the top level, beside these.
const NOT_FIELD_KEYS = new Set([
    'detail',
    'codes',
    'nonFieldErrors',
    'fields',
    'conflicts',
]);

export const parseApiFieldErrors = <TField extends string>(
    raw: unknown,
    fieldMap?: FieldErrorMap<TField>,
): FieldErrors<TField> => {
    if (!isRecord(raw)) return {};

    const fieldMapEntries = getFieldMapEntries(fieldMap);
    const hasFieldMap = Boolean(fieldMap);
    const fieldErrors = new Map<TField, string>();

    addFieldErrorContainer(
        fieldErrors,
        Object.fromEntries(
            Object.entries(raw).filter(([key]) => !NOT_FIELD_KEYS.has(key)),
        ),
        fieldMapEntries,
        hasFieldMap,
    );
    addFieldErrorContainer(
        fieldErrors,
        raw.fields,
        fieldMapEntries,
        hasFieldMap,
    );
    addConflictFieldErrors(
        fieldErrors,
        raw.conflicts,
        fieldMapEntries,
        hasFieldMap,
    );

    return Object.fromEntries(fieldErrors.entries()) as FieldErrors<TField>;
};
