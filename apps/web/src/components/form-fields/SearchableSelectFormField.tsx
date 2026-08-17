'use client';

import type { ComponentProps } from 'react';

import type { FieldPath, FieldValues } from 'react-hook-form';

import { SearchableSelect } from '@/components/select/searchable-select';
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';

import type { SelectFormFieldProps } from './types';

type SearchableSelectFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SelectFormFieldProps<TFieldValues, TName, TTransformedValues> &
    Omit<
        ComponentProps<typeof SearchableSelect>,
        'label' | 'onValueChange' | 'value'
    >;

/**
 * Same shape as `SingleSelectFormField`, for a list the person should search
 * rather than scroll: people, vehicles, countries. A field with a handful of
 * fixed options stays a plain select, where a search box is one step too many.
 */
export const SearchableSelectFormField = <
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
}: SearchableSelectFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className={className}>
                <FormControl>
                    <SearchableSelect
                        {...selectProps}
                        label={label}
                        showLabel={showLabel}
                        value={
                            typeof field.value === 'string' ? field.value : ''
                        }
                        onValueChange={field.onChange}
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
