'use client';

import { parseDate, type DateValue } from '@internationalized/date';
import {
    DateField,
    DateInput,
    DateSegment,
    I18nProvider,
} from 'react-aria-components';
import type { FieldPath, FieldValues } from 'react-hook-form';

import { segmentFocusClassName } from '@/components/inputs/segment-focus';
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

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// ISO string (YYYY-MM-DD) from the form -> react-aria DateValue. Incomplete
// or invalid values are treated as absent (validation is handled by Zod at
// the schema layer).
const parseIsoDate = (value: unknown): DateValue | null => {
    if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
        return null;
    }
    try {
        return parseDate(value);
    } catch {
        return null;
    }
};

type DateFieldFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    disabled?: boolean;
    inputClassName?: string;
    // Locale controls segment order (defaults to pl-PL: DD.MM.RRRR).
    locale?: string;
    // Earliest day (YYYY-MM-DD); an earlier one marks the field invalid as it is typed.
    minValue?: string;
};

// Date field based on react-aria (day/month/year segments). Returns the date
// to the form in ISO (YYYY-MM-DD) - the same contract as DatePickerFormField.
export const DateFieldFormField = <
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
    inputClassName,
    locale = 'pl-PL',
    minValue,
}: DateFieldFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field, fieldState }) => (
            <FormItem className={className}>
                <FormLabel
                    className={cn(!showLabel && 'sr-only', labelClassName)}
                >
                    {label}
                </FormLabel>
                <I18nProvider locale={locale}>
                    <FormControl>
                        <DateField
                            aria-label={
                                typeof label === 'string' ? label : undefined
                            }
                            value={parseIsoDate(field.value)}
                            onChange={(value) =>
                                field.onChange(value ? value.toString() : '')
                            }
                            onBlur={field.onBlur}
                            isDisabled={disabled}
                            // Undefined, not false, while valid: a controlled false
                            // switches off react-aria's own minValue check.
                            isInvalid={fieldState.invalid || undefined}
                            minValue={parseIsoDate(minValue) ?? undefined}
                            validationBehavior="aria"
                            granularity="day"
                            shouldForceLeadingZeros
                        >
                            <DateInput
                                className={cn(
                                    'border-input flex h-12 w-full items-center rounded-md border bg-white px-4 text-base transition-[color,box-shadow]',
                                    'dark:bg-input/30',
                                    'focus-within:border-ring focus-within:focus-ring',
                                    'data-[invalid=true]:border-destructive data-[invalid=true]:ring-destructive/20 dark:data-[invalid=true]:ring-destructive/40',
                                    'has-data-[disabled=true]:pointer-events-none has-data-[disabled=true]:opacity-50',
                                    inputClassName,
                                )}
                            >
                                {(segment) => (
                                    <DateSegment
                                        segment={segment}
                                        className={cn(
                                            '-mx-0.5 rounded-md px-1 py-0.5 tabular-nums transition-colors outline-none',
                                            segmentFocusClassName,
                                            'data-[placeholder=true]:text-muted-foreground',
                                            'data-[type=literal]:text-muted-foreground data-[type=literal]:mx-0 data-[type=literal]:px-0 data-[type=literal]:py-0',
                                            'data-[type=literal]:focus:text-muted-foreground data-[type=literal]:focus:bg-transparent',
                                        )}
                                    />
                                )}
                            </DateInput>
                        </DateField>
                    </FormControl>
                </I18nProvider>
                {description && (
                    <FormDescription>{description}</FormDescription>
                )}
                <FormMessage className={messageClassName} />
            </FormItem>
        )}
    />
);
