import type { ReactNode } from 'react';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

export type SharedFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = {
    control: Control<TFieldValues, unknown, TTransformedValues>;
    name: TName;
    label: ReactNode;
    description?: ReactNode;
    className?: string;
    labelClassName?: string;
    messageClassName?: string;
    showLabel?: boolean;
};

export type SelectFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = Omit<
    SharedFormFieldProps<TFieldValues, TName, TTransformedValues>,
    'label' | 'labelClassName'
> & {
    label: string;
};
