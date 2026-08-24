import {
    TOO_MANY_REQUESTS_STATUS,
    describeWait,
    parseWaitSeconds,
} from './rate-limit-copy';

export interface ParsedApiErrorResponse {
    status: number;
    message: string;
    messages: string[];
    raw: unknown;
}

export interface ApiMutationResult<TData> {
    success: boolean;
    status: number;
    data?: TData;
    error?: ParsedApiErrorResponse;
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

/**
 * A `conflicts` entry is either a plain string (availability conflicts) or a
 * `{field, message}` pair naming the colliding field (lesson conflicts). Only
 * the message is meant for the user: falling back to `collectStringMessages`
 * for the whole entry would also collect the `field` value itself
 * ("enrollmentUuid"), since it is a value, not a key, in that shape.
 */
const collectConflictMessages = (conflicts: unknown): string[] => {
    if (!Array.isArray(conflicts)) return [];

    return conflicts.flatMap((conflict) => {
        if (typeof conflict === 'string') return [conflict];
        if (!isRecord(conflict)) return [];

        return collectStringMessages(
            conflict.message ?? conflict.detail ?? conflict.error,
        );
    });
};

const getPrimaryErrorSource = (raw: unknown): unknown => {
    if (!isRecord(raw)) return raw;

    return (
        raw.detail ??
        raw.message ??
        raw.error ??
        raw.errors ??
        raw.fields ??
        raw.nonFieldErrors ??
        raw.non_field_errors ??
        raw.conflicts ??
        raw
    );
};

export const parseApiErrorResponse = async (
    response: Response,
    fallback: string,
): Promise<ParsedApiErrorResponse> => {
    const raw = await readJsonSafely(response);

    // A throttled write is the one status whose own wording must not reach the
    // user: DRF answers "Żądanie zostało zdławione. Expected available in 83109
    // seconds." - half Polish, half English, and counted in seconds nobody wants
    // to divide by 3600. The wait comes from Retry-After, which DRF always sets
    // alongside the 429.
    if (response.status === TOO_MANY_REQUESTS_STATUS) {
        const message = `Za dużo zapytań w krótkim czasie. ${describeWait(
            parseWaitSeconds(response.headers.get('retry-after') ?? undefined),
        )}`;
        return { status: response.status, message, messages: [message], raw };
    }

    const primarySource = getPrimaryErrorSource(raw);
    const messages =
        isRecord(raw) && primarySource === raw.conflicts
            ? collectConflictMessages(primarySource)
            : collectStringMessages(primarySource);

    return {
        status: response.status,
        message: messages.length > 0 ? messages.join(' ') : fallback,
        messages,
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

/**
 * The backend's own message, or undefined when it did not send one.
 *
 * Mutation clients report `message?: string` and let the action supply the
 * Polish fallback, so "no message" has to stay undefined. Reading `body.detail`
 * by hand instead, as several clients did, drops every field-keyed DRF
 * validation error (`{"endsAt": ["..."]}`), which is exactly where the backend
 * puts its most specific messages.
 */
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
            conflict.message ?? conflict.detail ?? conflict.error,
            fieldMapEntries,
            hasFieldMap,
        );
    });
};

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
        raw.fields,
        fieldMapEntries,
        hasFieldMap,
    );
    addFieldErrorContainer(
        fieldErrors,
        raw.errors,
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

export const parseApiMutationResponse = async <TData>(
    response: Response,
    parseData: (raw: unknown) => TData,
    fallback: string,
): Promise<ApiMutationResult<TData>> => {
    if (!response.ok) {
        return {
            success: false,
            status: response.status,
            error: await parseApiErrorResponse(response, fallback),
        };
    }

    const raw = await readJsonSafely(response);

    return {
        success: true,
        status: response.status,
        data: parseData(raw),
    };
};
