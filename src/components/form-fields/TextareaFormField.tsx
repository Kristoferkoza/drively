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
import { Textarea } from '@/components/ui/textarea';

import { cn } from '@/lib/cn';

import type { SharedFormFieldProps } from './types';

type TextareaFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<
        ComponentProps<'textarea'>,
        | 'className'
        | 'defaultValue'
        | 'name'
        | 'onBlur'
        | 'onChange'
        | 'ref'
        | 'value'
    > & {
        textareaClassName?: string;
    };

export const TextareaFormField = <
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
    textareaClassName,
    ...textareaProps
}: TextareaFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <Textarea
                        {...textareaProps}
                        {...field}
                        value={(field.value ?? '') as string}
                        className={textareaClassName}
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
