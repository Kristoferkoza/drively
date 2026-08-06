'use client';

import type { ReactNode } from 'react';

import type { Control, FieldPath, FieldValues } from 'react-hook-form';

import { TimeInput } from '@/components/inputs/TimeInput';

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
            inputComponent={TimeInput}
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
            inputComponent={TimeInput}
            inputClassName={inputClassName}
        />
    </div>
);
