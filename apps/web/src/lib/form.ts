/** Drop-in `FormData.get()` for string fields, with CRLF to LF normalization. */
const getField = (formData: FormData, field: string): string | null => {
    const value = formData.get(field);
    if (typeof value !== 'string') return null;

    return value.replace(/\r\n/g, '\n');
};

export const createFieldGetter = (formData: FormData) => {
    return (field: string): string | null => getField(formData, field);
};
