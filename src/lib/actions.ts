import 'server-only';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

export const INVALID_FORM_DATA_MESSAGE = 'Nieprawidłowe dane formularza.';
export const UNEXPECTED_SERVER_ERROR_MESSAGE =
    'Wystąpił nieoczekiwany błąd serwera.';

export type ValidationResult<TInput> =
    | { success: true; data: TInput }
    | { success: false };

type MaybePromise<T> = T | Promise<T>;

interface MutationContext<TInput, TResult> {
    input: TInput;
    result: TResult;
}

interface MutationErrorContext<TInput> {
    input: TInput;
    error: unknown;
}

interface MutationActionConfig<
    TInput,
    TResult,
    TState extends FormState = FormState,
> {
    parse: (formData: FormData) => ValidationResult<TInput>;
    mutate: (input: TInput) => Promise<TResult>;
    isSuccess?: (result: TResult) => boolean;
    revalidate?: (context: MutationContext<TInput, TResult>) => string[];
    success: (context: MutationContext<TInput, TResult>) => MaybePromise<
        NoInfer<TState>
    >;
    failure?: (context: MutationContext<TInput, TResult>) => MaybePromise<
        NoInfer<TState>
    >;
    catchError?: (context: MutationErrorContext<TInput>) => MaybePromise<
        NoInfer<TState>
    >;
    invalidMessage?: string;
    errorMessage?: string;
    logLabel?: string;
}

interface RunMutationConfig<TResult, TState extends FormState = FormState> {
    mutate: () => Promise<TResult>;
    isSuccess?: (result: TResult) => boolean;
    revalidate?: (result: TResult) => string[];
    success: (result: TResult) => MaybePromise<NoInfer<TState>>;
    failure?: (result: TResult) => MaybePromise<NoInfer<TState>>;
    catchError?: (error: unknown) => MaybePromise<NoInfer<TState>>;
    errorMessage?: string;
    logLabel?: string;
}

const isObjectWithSuccessFlag = (
    result: unknown,
): result is { success: boolean } => {
    return (
        result !== null &&
        typeof result === 'object' &&
        'success' in result &&
        typeof (result as { success?: unknown }).success === 'boolean'
    );
};

export const hasMutationSucceeded = (result: unknown): boolean => {
    if (isObjectWithSuccessFlag(result)) return result.success;
    return result !== null && result !== undefined && result !== false;
};

export const revalidatePaths = (paths: string[]) => {
    paths.forEach((path) => revalidatePath(path));
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

const collectStringMessages = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(collectStringMessages);
    if (isRecord(value)) {
        return Object.values(value).flatMap(collectStringMessages);
    }
    return [];
};

export const getApiErrorMessage = async (
    response: Response,
    fallback: string,
): Promise<string> => {
    try {
        const raw = (await response.json()) as unknown;
        if (!isRecord(raw)) return fallback;

        const detailMessages = collectStringMessages(raw.detail);
        if (detailMessages.length > 0) return detailMessages.join(' ');

        const fieldMessages = Object.values(raw).flatMap(collectStringMessages);
        if (fieldMessages.length > 0) return fieldMessages.join(' ');
    } catch {
        return fallback;
    }

    return fallback;
};

export const responseSucceeded = (response: Response): boolean => response.ok;

export const createMutationAction = <
    TInput,
    TResult,
    TState extends FormState = FormState,
>({
    parse,
    mutate,
    isSuccess = hasMutationSucceeded,
    revalidate,
    success,
    failure,
    catchError,
    invalidMessage = INVALID_FORM_DATA_MESSAGE,
    errorMessage = UNEXPECTED_SERVER_ERROR_MESSAGE,
    logLabel = 'createMutationAction',
}: MutationActionConfig<TInput, TResult, TState>) => {
    return async (_prev: TState, formData: FormData): Promise<TState> => {
        const validation = parse(formData);
        if (!validation.success) {
            return { success: false, message: invalidMessage } as TState;
        }

        try {
            const result = await mutate(validation.data);
            const context = { input: validation.data, result };

            if (!isSuccess(result)) {
                if (failure) return failure(context);
                return { success: false, message: errorMessage } as TState;
            }

            if (revalidate) {
                revalidatePaths(revalidate(context));
            }

            return success(context);
        } catch (error) {
            console.error(`[${logLabel}] API error:`, error);
            if (catchError) return catchError({ input: validation.data, error });
            return { success: false, message: errorMessage } as TState;
        }
    };
};

export const runMutationAction = async <
    TResult,
    TState extends FormState = FormState,
>({
    mutate,
    isSuccess = hasMutationSucceeded,
    revalidate,
    success,
    failure,
    catchError,
    errorMessage = UNEXPECTED_SERVER_ERROR_MESSAGE,
    logLabel = 'runMutationAction',
}: RunMutationConfig<TResult, TState>): Promise<TState> => {
    try {
        const result = await mutate();
        if (!isSuccess(result)) {
            if (failure) return failure(result);
            return { success: false, message: errorMessage } as TState;
        }

        if (revalidate) {
            revalidatePaths(revalidate(result));
        }

        return success(result);
    } catch (error) {
        console.error(`[${logLabel}] API error:`, error);
        if (catchError) return catchError(error);
        return { success: false, message: errorMessage } as TState;
    }
};
