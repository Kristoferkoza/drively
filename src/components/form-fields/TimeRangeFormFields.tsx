'use client';

import type { ReactNode } from 'react';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { cn } from '@/lib/cn';

import { InputFormField } from './InputFormField';

type TimeRangeFormFieldsProps<
    TFieldValues extends FieldValues,
    TTransformedValues = TFieldValues,
> = {
    control: Control<TFieldValues, unknown, TTransformedValues>;
    fromName: FieldPath<TFieldValues>;
    toName: FieldPath<TFieldValues>;
    fromLabel?: ReactNode;
    toLabel?: ReactNode;
    className?: string;
    fieldClassName?: string;
    inputClassName?: string;
};

export const TimeRangeFormFields = <
    TFieldValues extends FieldValues,
    TTransformedValues = TFieldValues,
>({
    control,
    fromName,
    toName,
    fromLabel = 'Od',
    toLabel = 'Do',
    className,
    fieldClassName,
    inputClassName,
}: TimeRangeFormFieldsProps<TFieldValues, TTransformedValues>) => (
    <div className={cn('grid gap-3 sm:grid-cols-2', className)}>
        <InputFormField<
            TFieldValues,
            FieldPath<TFieldValues>,
            TTransformedValues
        >
            control={control}
            name={fromName}
            label={fromLabel}
            type="time"
            className={fieldClassName}
            inputClassName={inputClassName}
        />
        <InputFormField<
            TFieldValues,
            FieldPath<TFieldValues>,
            TTransformedValues
        >
            control={control}
            name={toName}
            label={toLabel}
            type="time"
            className={fieldClassName}
            inputClassName={inputClassName}
        />
    </div>
);
