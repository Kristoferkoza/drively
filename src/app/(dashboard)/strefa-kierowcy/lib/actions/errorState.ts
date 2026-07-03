import { isApiResponseError, parseApiFieldErrors } from '@/lib/api-errors';
import type { FormState } from '@/types/formState';

interface DriverZoneFieldErrorFormState<
    TField extends string,
> extends FormState {
    fieldErrors?: Partial<Record<TField, string>>;
}

// Backend driver_zone (DRF) zwraca bledy polowe plasko ({"title": ["..."]}),
// a parseApiFieldErrors czyta kontenery fields/errors/conflicts - stad
// opakowanie surowego body w { errors: ... } przed mapowaniem.
export const getDriverZoneErrorFormState = <TField extends string>(
    error: unknown,
    fallback: string,
    fieldMap: Partial<Record<string, TField>>,
): DriverZoneFieldErrorFormState<TField> => {
    if (!isApiResponseError(error)) {
        return { success: false, message: fallback };
    }

    const fieldErrors = parseApiFieldErrors<TField>(
        { errors: error.error.raw },
        fieldMap,
    );

    return {
        success: false,
        message: error.message,
        ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
};
