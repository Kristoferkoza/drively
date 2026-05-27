import 'server-only';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

export const INVALID_FORM_DATA_MESSAGE = 'Nieprawidłowe dane formularza.';
export const UNEXPECTED_SERVER_ERROR_MESSAGE =
    'Wystąpił nieoczekiwany błąd serwera.';

export type ValidationResult<TInput> =
    | { success: true; data: TInput }
    | { success: false };

interface MutationContext<TInput, TResult> {
    input: TInput;
    result: TResult;
}

interface MutationActionConfig<TInput, TResult> {
    parse: (formData: FormData) => ValidationResult<TInput>;
    mutate: (input: TInput) => Promise<TResult>;
    isSuccess?: (result: TResult) => boolean;
    revalidate?: (context: MutationContext<TInput, TResult>) => string[];
    success: (context: MutationContext<TInput, TResult>) => FormState;
    invalidMessage?: string;
    errorMessage?: string;
    logLabel?: string;
}

interface RunMutationConfig<TResult> {
    mutate: () => Promise<TResult>;
    isSuccess?: (result: TResult) => boolean;
    revalidate?: (result: TResult) => string[];
    success: (result: TResult) => FormState;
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

export const createMutationAction = <TInput, TResult>({
    parse,
    mutate,
    isSuccess = hasMutationSucceeded,
    revalidate,
    success,
    invalidMessage = INVALID_FORM_DATA_MESSAGE,
    errorMessage = UNEXPECTED_SERVER_ERROR_MESSAGE,
    logLabel = 'createMutationAction',
}: MutationActionConfig<TInput, TResult>) => {
    return async (_prev: FormState, formData: FormData): Promise<FormState> => {
        const validation = parse(formData);
        if (!validation.success) {
            return { success: false, message: invalidMessage };
        }

        try {
            const result = await mutate(validation.data);
            if (!isSuccess(result)) {
                return { success: false, message: errorMessage };
            }

            const context = { input: validation.data, result };
            if (revalidate) {
                revalidatePaths(revalidate(context));
            }

            return success(context);
        } catch (error) {
            console.error(`[${logLabel}] API error:`, error);
            return { success: false, message: errorMessage };
        }
    };
};

export const runMutationAction = async <TResult>({
    mutate,
    isSuccess = hasMutationSucceeded,
    revalidate,
    success,
    errorMessage = UNEXPECTED_SERVER_ERROR_MESSAGE,
    logLabel = 'runMutationAction',
}: RunMutationConfig<TResult>): Promise<FormState> => {
    try {
        const result = await mutate();
        if (!isSuccess(result)) {
            return { success: false, message: errorMessage };
        }

        if (revalidate) {
            revalidatePaths(revalidate(result));
        }

        return success(result);
    } catch (error) {
        console.error(`[${logLabel}] API error:`, error);
        return { success: false, message: errorMessage };
    }
};
