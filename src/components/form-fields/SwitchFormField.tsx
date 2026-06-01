'use client';

import type { FieldPath, FieldValues } from 'react-hook-form';

import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';

import { cn } from '@/lib/cn';

import type { SharedFormFieldProps } from './types';

type SwitchFormFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues,
> = SharedFormFieldProps<TFieldValues, TName, TTransformedValues> & {
    disabled?: boolean;
    contentClassName?: string;
    switchClassName?: string;
};

export const SwitchFormField = <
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
    contentClassName,
    switchClassName,
    disabled,
}: SwitchFormFieldProps<TFieldValues, TName, TTransformedValues>) => (
    <FormField<TFieldValues, TName, TTransformedValues>
        control={control}
        name={name}
        render={({ field }) => {
            const checked = field.value === true;

            return (
                <FormItem className={cn('flex items-center gap-3', className)}>
                    <FormControl>
                        <Switch
                            checked={checked}
                            onCheckedChange={field.onChange}
                            onBlur={field.onBlur}
                            disabled={disabled}
                            className={switchClassName}
                        />
                    </FormControl>
                    <div
                        className={cn(
                            'space-y-1 leading-none',
                            contentClassName,
                        )}
                    >
                        <FormLabel className={cn('text-sm', labelClassName)}>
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
