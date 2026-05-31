'use client';

import type { ComponentProps, ComponentType } from 'react';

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

type InputValue = ComponentProps<'input'>['value'];

type InputFormFieldProps<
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
        | 'value'
    > & {
        inputComponent?: ComponentType<ComponentProps<'input'>>;
        inputClassName?: string;
        formatValue?: (value: string) => string;
    };

export const InputFormField = <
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
    inputComponent: InputComponent = Input,
    inputClassName,
    formatValue,
    ...inputProps
}: InputFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <InputComponent
                        {...inputProps}
                        {...field}
                        value={(field.value ?? '') as InputValue}
                        className={inputClassName}
                        onChange={(event) => {
                            if (!formatValue) {
                                field.onChange(event);
                                return;
                            }

                            field.onChange(formatValue(event.target.value));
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
