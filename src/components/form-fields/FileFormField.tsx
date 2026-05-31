'use client';

import type { ComponentProps } from 'react';

import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

import { cn } from '@/lib/cn';

import type { SharedFormFieldProps } from './types';

type FileFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<
        ComponentProps<'input'>,
        | 'className'
        | 'defaultValue'
        | 'name'
        | 'onBlur'
        | 'onChange'
        | 'ref'
        | 'type'
        | 'value'
    > & {
        inputClassName?: string;
    };

export const FileFormField = <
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
    inputClassName,
    ...inputProps
}: FileFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <Input
                        {...inputProps}
                        ref={field.ref}
                        type="file"
                        name={field.name}
                        className={inputClassName}
                        onBlur={field.onBlur}
                        onChange={(event) => {
                            field.onChange(event.target.files?.item(0));
                        }}
                    />
                </FormControl>
                {description ? (
                    <FormDescription>{description}</FormDescription>
                ) : null}
                <FormMessage className={messageClassName} />
            </FormItem>
        )}
    />
);
