'use client';

import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

interface FieldErrorProps extends ComponentProps<'p'> {
    message?: string;
}

export const FieldError = ({
    message,
    className,
    ...props
}: FieldErrorProps) => {
    if (!message) return null;

    return (
        <p className={cn('text-destructive text-xs', className)} {...props}>
            {message}
        </p>
    );
};
