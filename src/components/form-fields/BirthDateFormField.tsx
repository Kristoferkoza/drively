'use client';

import { useEffect, useState, type ChangeEvent } from 'react';

import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

import {
    birthDateDigitsToDisplay,
    birthDateDigitsToIso,
    birthDateIsoToDisplay,
} from '@/lib/birth-date';
import { cn } from '@/lib/cn';

import type { SharedFormFieldProps } from './types';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type BirthDateInputProps = {
    name: string;
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    disabled?: boolean;
    placeholder?: string;
    className?: string;
};

// Maskowane pole daty urodzenia (DD.MM.RRRR). Szybsze do wypelnienia niz
// kalendarz przy odleglych rocznikach - uzytkownik po prostu wpisuje cyfry.
// Wewnetrznie trzyma tekst wyswietlany, a do formularza oddaje date w ISO
// (YYYY-MM-DD) - taki sam kontrakt jak DatePickerFormField.
const BirthDateInput = ({
    name,
    value,
    onChange,
    onBlur,
    disabled,
    placeholder = 'DD.MM.RRRR',
    className,
}: BirthDateInputProps) => {
    const [display, setDisplay] = useState(() => birthDateIsoToDisplay(value));

    // Synchronizacja z wartoscia ustawiona z zewnatrz (reset formularza,
    // wstepne wypelnienie). W trakcie pisania value nie jest pelnym ISO,
    // wiec efekt nie nadpisuje tego, co wpisuje uzytkownik.
    useEffect(() => {
        if (ISO_DATE_PATTERN.test(value)) {
            const next = birthDateIsoToDisplay(value);
            setDisplay((prev) => (prev === next ? prev : next));
        } else if (value === '') {
            setDisplay((prev) => (prev === '' ? prev : ''));
        }
    }, [value]);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextDisplay = birthDateDigitsToDisplay(event.target.value);
        setDisplay(nextDisplay);

        // Pelna data -> ISO; niepelna -> tekst (nie przejdzie walidacji);
        // puste -> '' (komunikat "wymagane").
        const iso = birthDateDigitsToIso(event.target.value);
        onChange(iso || nextDisplay);
    };

    return (
        <Input
            name={name}
            value={display}
            onChange={handleChange}
            onBlur={onBlur}
            disabled={disabled}
            placeholder={placeholder}
            inputMode="numeric"
            autoComplete="bday"
            maxLength={10}
            className={cn('tracking-wider', className)}
        />
    );
};

type BirthDateFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    placeholder?: string;
    disabled?: boolean;
    inputClassName?: string;
};

export const BirthDateFormField = <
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
    placeholder,
    disabled,
    inputClassName,
}: BirthDateFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <BirthDateInput
                        name={field.name}
                        value={
                            typeof field.value === 'string' ? field.value : ''
                        }
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={disabled}
                        placeholder={placeholder}
                        className={inputClassName}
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
