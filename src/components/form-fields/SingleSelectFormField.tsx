'use client';

import type { ComponentType } from 'react';

import type { FieldPath, FieldValues } from 'react-hook-form';

import { SingleSelect } from '@/components/select/single-select';
import type { SingleSelectBaseProps } from '@/components/select/single-select/types';
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';

import type { SelectFormFieldProps } from './types';

type ControlledSingleSelectProps = SingleSelectBaseProps & {
    value?: string;
    onValueChange?: (value: string) => void;
};

const ControlledSingleSelect =
    SingleSelect as ComponentType<ControlledSingleSelectProps>;

type SingleSelectFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SelectFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<
        SingleSelectBaseProps,
        'defaultValue' | 'label' | 'name' | 'onValueChange' | 'value'
    >;

export const SingleSelectFormField = <
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
>({
    control,
    name,
    label,
    description,
    className,
    messageClassName,
    showLabel = true,
    ...selectProps
}: SingleSelectFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className={className}>
                <FormControl>
                    <ControlledSingleSelect
                        {...selectProps}
                        label={label}
                        name={field.name}
                        showLabel={showLabel}
                        value={
                            typeof field.value === 'string' ? field.value : ''
                        }
                        onValueChange={field.onChange}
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
