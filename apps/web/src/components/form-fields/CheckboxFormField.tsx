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

            // With a description the label block is several lines tall, so the
            // box belongs at the top of it. A bare label is one line, and the
            // same rule left the box three pixels above the text: `items-start`
            // plus `mt-0.5` aligned a 16px box against a 26px line box, which is
            // exactly what the eye reads as crooked.
            const hasDescription = Boolean(description);

            return (
                // No box by default. The framed variant was the default and 11
                // of 18 call sites immediately undid it with `border-0 p-0`,
                // which is the codebase saying the default is backwards: a
                // checkbox is a control, and a frame around every one of them
                // turns a list of conditions into a stack of cards. A screen
                // that genuinely wants a selection card passes the frame in
                // `className`.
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
                                // The label is the target, not the box: 16 px
                                // cannot grow without turning a checklist into
                                // a row of tiles, and `htmlFor` already makes
                                // the label toggle the box. Expanding the box's
                                // hit area instead would overlap its neighbour,
                                // measured at 12 px apart in this very list.
                                // Skipped when a description is present: that
                                // block is already tall, and a forced height
                                // would only separate the two.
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
