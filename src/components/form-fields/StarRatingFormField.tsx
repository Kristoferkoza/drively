'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    StarRatingInput,
    type StarRatingValue,
} from '@/components/reviews/StarRatingInput';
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

type StarRatingFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    disabled?: boolean;
    radioClassName?: string;
    starClassName?: string;
};

export const StarRatingFormField = <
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
    disabled,
    radioClassName,
    starClassName,
}: StarRatingFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => {
            const numericValue = Number(field.value) || null;

            const setRating = (rating: StarRatingValue) => {
                field.onChange(String(rating));
                field.onBlur();
            };

            return (
                <FormItem className={className}>
                    <FormLabel
                        className={cn(!showLabel && 'sr-only', labelClassName)}
                    >
                        {label}
                    </FormLabel>
                    <FormControl>
                        <StarRatingInput
                            name={field.name}
                            value={numericValue}
                            disabled={disabled}
                            onBlur={field.onBlur}
                            onValueChange={setRating}
                            aria-label={
                                typeof label === 'string' ? label : 'Ocena'
                            }
                            radioClassName={radioClassName}
                            starClassName={starClassName}
                        />
                    </FormControl>
                    {description && (
                        <FormDescription>{description}</FormDescription>
                    )}
                    <FormMessage className={messageClassName} />
                </FormItem>
            );
        }}
    />
);
