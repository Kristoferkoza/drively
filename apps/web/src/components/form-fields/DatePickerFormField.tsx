'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    DatePicker,
    type SingleDatePickerProps,
} from '@/components/date-picker';
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';

import { cn } from '@/lib/cn';

import type { SharedFormFieldProps } from './types';

type DatePickerFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<
        SingleDatePickerProps,
        'defaultValue' | 'mode' | 'name' | 'onBlur' | 'onValueChange' | 'value'
    >;

export const DatePickerFormField = <
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
>({
    control,
    name,
    label,
    description,
    className,
    labelClassName,
    messageClassName,
    showLabel = true,
    ...datePickerProps
}: DatePickerFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className={className}>
                <FormLabel
                    className={cn(!showLabel && 'sr-only', labelClassName)}
                >
                    {label}
                </FormLabel>
                <FormControl>
                    <DatePicker
                        aria-label={
                            typeof label === 'string' ? label : undefined
                        }
                        {...datePickerProps}
                        mode="single"
                        name={field.name}
                        value={
                            typeof field.value === 'string' ? field.value : ''
                        }
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                    />
                </FormControl>
                {description && (
                    <FormDescription>{description}</FormDescription>
                )}
                <FormMessage className={messageClassName} />
            </FormItem>
        )}
    />
);
