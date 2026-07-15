'use client';

import * as React from 'react';

import { CircleIcon } from 'lucide-react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

const RadioGroup = ({
    className,
    ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) => {
    return (
        <RadioGroupPrimitive.Root
            data-slot="radio-group"
            className={cn('grid gap-3', className)}
            {...props}
        />
    );
};

const Radio = ({
    className,
    hideIndicator = false,
    children,
    ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item> & {
    hideIndicator?: boolean;
}) => {
    return (
        <RadioGroupPrimitive.Item
            data-slot="radio"
            className={cn(
                'border-input text-primary-text focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-full border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
                className,
            )}
            {...props}
        >
            {children ??
                (!hideIndicator && (
                    <RadioGroupPrimitive.Indicator
                        data-slot="radio-indicator"
                        className="flex items-center justify-center"
                    >
                        <CircleIcon className="fill-primary text-primary-text size-2.5" />
                    </RadioGroupPrimitive.Indicator>
                ))}
        </RadioGroupPrimitive.Item>
    );
};

export { Radio, RadioGroup };
