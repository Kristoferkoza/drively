import type { ValidationResult } from '@/lib/actions';

type ParseOutcome<TInput> =
    | { success: true; data: TInput }
    | { success: false; error?: { issues: { message: string }[] } };

/** A `safeParse` as a `parse` answer; with a fallback, a refusal carries the first issue's wording. */
export const toValidationResult = <TInput>(
    parsed: ParseOutcome<TInput>,
    fallbackMessage?: string,
): ValidationResult<TInput> => {
    if (parsed.success) return { success: true, data: parsed.data };
    if (fallbackMessage === undefined) return { success: false };
    return {
        success: false,
        message: parsed.error?.issues[0]?.message ?? fallbackMessage,
    };
};
