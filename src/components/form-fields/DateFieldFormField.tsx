'use client';

import { parseDate, type DateValue } from '@internationalized/date';
import {
    DateField,
    DateInput,
    DateSegment,
    I18nProvider,
} from 'react-aria-components';
import type { FieldPath, FieldValues } from 'react-hook-form';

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

// String ISO (YYYY-MM-DD) z formularza -> DateValue react-aria. Wartosci
// niepelne/niepoprawne traktujemy jak brak (walidacje robi Zod na warstwie
// schematu).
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
    // Locale steruje kolejnoscia segmentow (domyslnie pl-PL: DD.MM.RRRR).
    locale?: string;
};

// Pole daty oparte na react-aria (segmenty dzien/miesiac/rok). Do formularza
// oddaje date w ISO (YYYY-MM-DD) - taki sam kontrakt jak DatePickerFormField.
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
                            isInvalid={fieldState.invalid}
                            granularity="day"
                            shouldForceLeadingZeros
                        >
                            <DateInput
                                className={cn(
                                    'border-input flex h-12 w-full items-center rounded-md border bg-white px-4 text-base shadow-xs transition-[color,box-shadow]',
                                    'dark:bg-input/30',
                                    'focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]',
                                    'data-[invalid=true]:border-destructive',
                                    'has-[[data-disabled=true]]:pointer-events-none has-[[data-disabled=true]]:opacity-50',
                                    inputClassName,
                                )}
                            >
                                {(segment) => (
                                    <DateSegment
                                        segment={segment}
                                        className={cn(
                                            'rounded px-0.5 tabular-nums outline-none',
                                            'focus:bg-primary focus:text-primary-foreground',
                                            'data-[placeholder=true]:text-muted-foreground',
                                            'data-[type=literal]:text-muted-foreground data-[type=literal]:px-0',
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
