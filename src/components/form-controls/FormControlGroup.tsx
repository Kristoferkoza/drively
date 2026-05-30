'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import { FieldError } from './FieldError';

interface FormControlGroupProps extends ComponentProps<'div'> {
    id: string;
    label: ReactNode;
    description?: ReactNode;
    error?: string;
    labelClassName?: string;
    children: ReactNode;
}

export const FormControlGroup = ({
    id,
    label,
    description,
    error,
    labelClassName,
    className,
    children,
    ...props
}: FormControlGroupProps) => (
    <div className={cn('space-y-2', className)} {...props}>
        <Label
            htmlFor={id}
            className={labelClassName}
            aria-invalid={Boolean(error)}
        >
            {label}
        </Label>
        {children}
        {description ? (
            <p className="text-muted-foreground text-xs">{description}</p>
        ) : null}
        <FieldError message={error} />
    </div>
);
