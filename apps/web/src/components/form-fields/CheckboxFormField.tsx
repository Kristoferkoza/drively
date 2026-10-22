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
> = Omit<
    SharedFormFieldProps<TFieldValues, TName, TTransformedValues>,
    'showLabel'
> & {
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

            // With a description the label block is several lines tall and the
            // box belongs at its top. On a one-line label the same rule left
            // the box three pixels high, which reads as crooked.
            const hasDescription = Boolean(description);

            return (
                // No frame by default: a frame around every checkbox turns a
                // list of conditions into a stack of cards. A screen that
                // wants a selection card passes one in `className`.
                <FormItem
                    className={cn(
                        'flex flex-row gap-3',
                        hasDescription ? 'items-start' : 'items-center',
                        className,
                    )}
                >
                    {submitValue && (
                        <input
                            type="hidden"
                            name={field.name}
                            value={String(checked)}
                            disabled={disabled}
                        />
                    )}
                    <FormControl>
                        <Checkbox
                            checked={checked}
                            onCheckedChange={(
                                value: boolean | 'indeterminate',
                            ) => field.onChange(value === true)}
                            onBlur={field.onBlur}
                            disabled={disabled}
                            className={cn(
                                hasDescription && 'mt-0.5',
                                checkboxClassName,
                            )}
                        />
                    </FormControl>
                    <div
                        className={cn(
                            'space-y-1 leading-none',
                            contentClassName,
                        )}
                    >
                        <FormLabel
                            className={cn(
                                // The label is the target: 16 px cannot grow
                                // without turning a checklist into tiles, and
                                // `htmlFor` already toggles the box.
                                !hasDescription && 'max-sm:min-h-11',
                                hasDescription && 'leading-relaxed',
                                labelClassName,
                            )}
                        >
                            {label}
                        </FormLabel>
                        {description && (
                            <FormDescription>{description}</FormDescription>
                        )}
                        <FormMessage className={messageClassName} />
                    </div>
                </FormItem>
            );
        }}
    />
);
