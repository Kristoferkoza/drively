import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

type BackendFieldKey<TBackendFieldErrors extends object> = Extract<
    keyof TBackendFieldErrors,
    string
>;
type FieldErrorMapping<
    TFieldValues extends FieldValues,
    TBackendFieldErrors extends object,
> = Partial<
    Record<BackendFieldKey<TBackendFieldErrors>, FieldPath<TFieldValues>>
>;
type FieldErrorMappingEntry<TFieldValues extends FieldValues> = [
    string,
    FieldPath<TFieldValues> | undefined,
];

interface ApplyFieldErrorsForm<TFieldValues extends FieldValues> {
    setError: UseFormSetError<TFieldValues>;
}

export const applyFieldErrors = <
    TFieldValues extends FieldValues,
    TBackendFieldErrors extends object,
>(
    form: ApplyFieldErrorsForm<TFieldValues>,
    fieldErrors: TBackendFieldErrors | undefined,
    mapping: FieldErrorMapping<TFieldValues, TBackendFieldErrors>,
): void => {
    if (!fieldErrors) return;

    const entries = Object.entries(
        mapping,
    ) as FieldErrorMappingEntry<TFieldValues>[];

    entries.forEach(([backendField, formField]) => {
        if (!formField) return;

        const message = fieldErrors[backendField as keyof TBackendFieldErrors];
        if (typeof message !== 'string' || !message) return;

        form.setError(formField, {
            type: 'server',
            message,
        });
    });
};
