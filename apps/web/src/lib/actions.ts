import 'server-only';

import { revalidatePath } from 'next/cache';

import {
    INVALID_FORM_DATA_MESSAGE,
    UNEXPECTED_SERVER_ERROR,
} from '@/lib/errors';
import { SessionExpiredError } from '@/server/read-mutation';
import { redirectToLogin } from '@/server/session-expired';
import type { FormState } from '@/types/form-state';

export type ValidationResult<TInput> =
    | { success: true; data: TInput }
    | {
          success: false;
          message?: string;
          fieldErrors?: Record<string, string>;
      };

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
    success: (
        context: MutationContext<TInput, TResult>,
    ) => MaybePromise<NoInfer<TState>>;
    failure?: (
        context: MutationContext<TInput, TResult>,
    ) => MaybePromise<NoInfer<TState>>;
    catchError?: (
        context: MutationErrorContext<TInput>,
    ) => MaybePromise<NoInfer<TState>>;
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

const hasMutationSucceeded = (result: unknown): boolean => {
    if (isObjectWithSuccessFlag(result)) return result.success;
    return result !== null && result !== undefined && result !== false;
};

export const revalidatePaths = (paths: string[]) => {
    paths.forEach((path) => revalidatePath(path));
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
    errorMessage = UNEXPECTED_SERVER_ERROR,
    logLabel = 'createMutationAction',
}: MutationActionConfig<TInput, TResult, TState>) => {
    return async (_prev: TState, formData: FormData): Promise<TState> => {
        const validation = parse(formData);
        if (!validation.success) {
            return {
                success: false,
                ...(validation.fieldErrors
                    ? { fieldErrors: validation.fieldErrors }
                    : {}),
                message: validation.message ?? invalidMessage,
            } as TState;
        }

        try {
            const result = await mutate(validation.data);
            const context = { input: validation.data, result };

            if (!isSuccess(result)) {
                if (failure) return await failure(context);
                return { success: false, message: errorMessage } as TState;
            }

            if (revalidate) {
                revalidatePaths(revalidate(context));
            }

            return await success(context);
        } catch (error) {
            if (error instanceof SessionExpiredError) return redirectToLogin();
            console.error(`[${logLabel}] API error:`, error);
            if (catchError)
                return await catchError({ input: validation.data, error });
            return { success: false, message: errorMessage } as TState;
        }
    };
};

interface ReportMutationActionConfig<TInput> {
    parse: (formData: FormData) => ValidationResult<TInput>;
    mutate: (
        input: TInput,
    ) => Promise<{ report: unknown; errorMessage?: string }>;
    successMessage: string;
    invalidMessage: string;
    errorMessage: string;
    logLabel: string;
}

// A report never changes what the reporter sees (only a moderator's or the
// support queue does), so it never revalidates a path.
export const createReportMutationAction = <TInput>({
    parse,
    mutate,
    successMessage,
    invalidMessage,
    errorMessage,
    logLabel,
}: ReportMutationActionConfig<TInput>) =>
    createMutationAction({
        parse,
        mutate,
        isSuccess: (result) => Boolean(result.report),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? errorMessage,
        }),
        success: () => ({ success: true, message: successMessage }),
        invalidMessage,
        errorMessage,
        logLabel,
    });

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
    errorMessage = UNEXPECTED_SERVER_ERROR,
    logLabel = 'runMutationAction',
}: RunMutationConfig<TResult, TState>): Promise<TState> => {
    try {
        const result = await mutate();
        if (!isSuccess(result)) {
            if (failure) return await failure(result);
            return { success: false, message: errorMessage } as TState;
        }

        if (revalidate) {
            revalidatePaths(revalidate(result));
        }

        return await success(result);
    } catch (error) {
        if (error instanceof SessionExpiredError) return redirectToLogin();
        console.error(`[${logLabel}] API error:`, error);
        if (catchError) return await catchError(error);
        return { success: false, message: errorMessage } as TState;
    }
};
