'use client';

import type { ComponentType } from 'react';

import type { FieldPath, FieldValues } from 'react-hook-form';

import { MultiSelect } from '@/components/select/multi-select';
import type { MultiSelectBaseProps } from '@/components/select/multi-select/types';
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';

import type { SelectFormFieldProps } from './types';

type ControlledMultiSelectProps = MultiSelectBaseProps & {
    name?: string;
    value?: string[];
    onValueChange?: (value: string[]) => void;
};

const ControlledMultiSelect =
    MultiSelect as ComponentType<ControlledMultiSelectProps>;

type MultiSelectFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SelectFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<MultiSelectBaseProps, 'label' | 'name' | 'onValueChange' | 'value'>;

export const MultiSelectFormField = <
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
}: MultiSelectFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className={className}>
                <FormControl>
                    <ControlledMultiSelect
                        {...selectProps}
                        label={label}
                        name={field.name}
                        showLabel={showLabel}
                        value={Array.isArray(field.value) ? field.value : []}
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
