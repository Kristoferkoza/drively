'use client';

import type { ReactNode } from 'react';

import { REGEXP_ONLY_DIGITS } from 'input-otp';
import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';

import { cn } from '@/lib/cn';
import { PKK_DIGITS, PKK_GROUPS, toPkkDigits } from '@/lib/pkk';

import type { SharedFormFieldProps } from './types';

type PkkNumberFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = Omit<
    SharedFormFieldProps<TFieldValues, TName, TTransformedValues>,
    'label'
> & {
    label?: ReactNode;
    disabled?: boolean;
};

/**
 * The PKK number, as twenty digits in four groups of five.
 *
 * The number is printed in those groups, so the person reading it off a printout
 * checks a block at a time instead of counting twenty characters in a row, and an
 * empty slot is visible without reading anything. Only digits reach the form: the
 * field once suggested "np. PKK-123456" and taught people a format that does not
 * exist.
 */
export const PkkNumberFormField = <
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
>({
    control,
    name,
    label = 'Numer PKK',
    description,
    className,
    labelClassName,
    messageClassName,
    showLabel = true,
    disabled,
}: PkkNumberFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <InputOTP
                        maxLength={PKK_DIGITS}
                        pattern={REGEXP_ONLY_DIGITS}
                        inputMode="numeric"
                        autoComplete="off"
                        name={field.name}
                        value={toPkkDigits(String(field.value ?? ''))}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={disabled}
                        containerClassName="flex-wrap gap-1.5"
                    >
                        {PKK_GROUPS.map((group) => (
                            <InputOTPGroup key={group[0]}>
                                {group.map((index) => (
                                    <InputOTPSlot key={index} index={index} />
                                ))}
                            </InputOTPGroup>
                        ))}
                    </InputOTP>
                </FormControl>
                {description && (
                    <FormDescription>{description}</FormDescription>
                )}
                <FormMessage className={messageClassName} />
            </FormItem>
        )}
    />
);
