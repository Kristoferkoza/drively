/**
 * Extracts a form field value with CRLF -> LF normalization.
 * Drop-in replacement for `FormData.get()` for string fields.
 */
export const getField = (formData: FormData, field: string): string | null => {
    const value = formData.get(field);
    if (typeof value !== 'string') return null;

    return value.replace(/\r\n/g, '\n');
};

/** Creates a field getter for a FormData object. */
export const createFieldGetter = (formData: FormData) => {
    return (field: string): string | null => getField(formData, field);
};
