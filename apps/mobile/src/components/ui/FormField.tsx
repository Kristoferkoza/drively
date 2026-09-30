import { type TextInputProps } from 'react-native';

import {
    Controller,
    type Control,
    type FieldValues,
    type Path,
} from 'react-hook-form';

import { Field } from './Field';
import { Input } from './Input';

type FormFieldProps<T extends FieldValues> = {
    control: Control<T>;
    name: Path<T>;
    label: string;
    error?: string;
} & Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'>;

// The accessible name comes from the label, so the label the eye reads and the
// label the screen reader gets cannot drift apart. The ref lets a failed submit
// focus the first invalid field, which brings it on screen.
export function FormField<T extends FieldValues>({
    control,
    name,
    label,
    error,
    ...inputProps
}: FormFieldProps<T>) {
    return (
        <Field label={label} error={error}>
            <Controller
                control={control}
                name={name}
                render={({ field: { onChange, onBlur, value, ref } }) => (
                    <Input
                        ref={ref}
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        accessibilityLabel={label}
                        {...inputProps}
                    />
                )}
            />
        </Field>
    );
}
