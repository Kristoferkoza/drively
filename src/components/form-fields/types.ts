import type { ReactNode } from 'react';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

export type SharedFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
> = {
    control: Control<TFieldValues>;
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
> = Omit<
    SharedFormFieldProps<TFieldValues, TName>,
    'label' | 'labelClassName'
> & {
    label: string;
};
