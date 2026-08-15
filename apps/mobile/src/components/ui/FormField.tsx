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

/**
 * A labelled text input wired to react-hook-form.
 *
 * The three pieces always appear together and always in this order, so the
 * screens name the field and its keyboard behaviour and nothing else. The
 * accessible name comes from the label, because a label the eye can read and a
 * label the screen reader gets should not be two separate decisions.
 */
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
                render={({ field: { onChange, onBlur, value } }) => (
                    <Input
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
