'use client';

import { useState, type ComponentProps } from 'react';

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
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

import { cn } from '@/lib/cn';
import {
    DEFAULT_COUNTRY,
    clipNationalDigits,
    formatPhoneValue,
    parsePhoneValue,
    reconcileTypedPhoneInput,
} from '@/lib/phone';

import { CountryDialSelect } from './CountryDialSelect';
import type { SharedFormFieldProps } from './types';

type PhoneControlProps = Pick<
    ComponentProps<'input'>,
    'id' | 'aria-describedby' | 'aria-invalid'
> & {
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    name: string;
    disabled?: boolean;
};

const PhoneControl = ({
    value,
    onChange,
    onBlur,
    name,
    disabled,
    ...ariaProps
}: PhoneControlProps) => {
    const { country: parsedCountry, nationalDigits } = parsePhoneValue(value);

    // An empty field carries no dialling code, so the pick has to be remembered
    // here.
    const [pickedCountry, setPickedCountry] = useState(
        parsedCountry ?? DEFAULT_COUNTRY,
    );

    // The stored number names a dialling code, not a country, and several
    // countries share one. So when the pick agrees with what is stored, the pick
    // wins and somebody who chose the United States is not shown Canada.
    const country =
        parsedCountry && parsedCountry.dial !== pickedCountry.dial
            ? parsedCountry
            : pickedCountry;

    return (
        // h-12, because the group draws its own border around a 48 px control
        // and would stand 2 px taller than the plain input next to it in a row.
        <InputGroup className="h-12">
            <InputGroupAddon
                align="inline-start"
                // has-[>button]:ml-0 cancels the addon's own negative margin. It
                // exists to tuck a small ghost icon button in, and here it pulled
                // the whole dialling code trigger 7 px left of the field border,
                // which the popover then faithfully lined up with.
                className="border-input self-stretch border-r p-0 has-[>button]:ml-0"
            >
                <CountryDialSelect
                    country={country}
                    disabled={disabled}
                    onSelect={(next) => {
                        setPickedCountry(next);
                        onChange(
                            formatPhoneValue(
                                next.dial,
                                clipNationalDigits(nationalDigits, next.dial),
                            ),
                        );
                    }}
                />
            </InputGroupAddon>

            <InputGroupInput
                {...ariaProps}
                className="h-full"
                name={name}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="123456789"
                value={nationalDigits}
                disabled={disabled}
                onBlur={onBlur}
                onChange={(event) => {
                    const { dialCode, nationalDigits: typedDigits } =
                        reconcileTypedPhoneInput(
                            event.target.value,
                            country.dial,
                        );

                    onChange(
                        formatPhoneValue(
                            dialCode,
                            clipNationalDigits(typedDigits, dialCode),
                        ),
                    );
                }}
            />
        </InputGroup>
    );
};

type PhoneFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    disabled?: boolean;
};

/**
 * Phone number as a dialling code and the national digits, never as one box the
 * person has to guess the format of. The digits box takes digits only, so the
 * question of spaces cannot come up, and the form stores "+48 123 456 789".
 */
export const PhoneFormField = <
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
}: PhoneFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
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
                    <PhoneControl
                        name={field.name}
                        value={
                            typeof field.value === 'string' ? field.value : ''
                        }
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={disabled ?? field.disabled}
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
