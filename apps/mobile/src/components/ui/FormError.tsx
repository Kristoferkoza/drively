import { type ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { Text } from './Text';

// The failure line of a field, a mutation or a screen; the caller sets the spacing.
export function FormError({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <Text
            accessibilityRole="alert"
            className={cn('text-dense text-destructive', className)}
        >
            {children}
        </Text>
    );
}
