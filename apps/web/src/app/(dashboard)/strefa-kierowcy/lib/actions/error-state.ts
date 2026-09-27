import { isApiResponseError, parseApiFieldErrors } from '@/lib/api-errors';
import type { FormState } from '@/types/form-state';

interface DriverZoneFieldErrorFormState<
    TField extends string,
> extends FormState {
    fieldErrors?: Partial<Record<TField, string>>;
}

export const getDriverZoneErrorFormState = <TField extends string>(
    error: unknown,
    fallback: string,
    fieldMap: Partial<Record<string, TField>>,
): DriverZoneFieldErrorFormState<TField> => {
    if (!isApiResponseError(error)) {
        return { success: false, message: fallback };
    }

    const fieldErrors = parseApiFieldErrors<TField>(error.error.raw, fieldMap);

    return {
        success: false,
        message: error.message,
        ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
};
