'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';

import { Checkbox } from '@/components/ui/checkbox';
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

type CheckboxFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    disabled?: boolean;
    checkboxClassName?: string;
    contentClassName?: string;
    submitValue?: boolean;
};

export const CheckboxFormField = <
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
    checkboxClassName,
    contentClassName,
    disabled,
    submitValue = true,
}: CheckboxFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => {
            const checked = field.value === true;

            return (
                <FormItem
                    className={cn(
                        'flex flex-row items-start gap-3 rounded-lg border p-4',
                        className,
                    )}
                >
                    {submitValue ? (
                        <input
                            type="hidden"
                            name={field.name}
                            value={String(checked)}
                            disabled={disabled}
                        />
                    ) : null}
                    <FormControl>
                        <Checkbox
                            checked={checked}
                            onCheckedChange={(
                                value: boolean | 'indeterminate',
                            ) => field.onChange(value === true)}
                            onBlur={field.onBlur}
                            disabled={disabled}
                            className={cn('mt-0.5', checkboxClassName)}
                        />
                    </FormControl>
                    <div
                        className={cn(
                            'space-y-1 leading-none',
                            contentClassName,
                        )}
                    >
                        <FormLabel
                            className={cn('leading-relaxed', labelClassName)}
                        >
                            {label}
                        </FormLabel>
                        {description ? (
                            <FormDescription>{description}</FormDescription>
                        ) : null}
                        <FormMessage className={messageClassName} />
                    </div>
                </FormItem>
            );
        }}
    />
);
