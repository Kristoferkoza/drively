'use client';

import type { ComponentProps } from 'react';

import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

type PendingActionButtonProps = Omit<
    ComponentProps<typeof Button>,
    'disabled' | 'type'
>;

// Submit button for simple row action forms (suspend/delete): prevents a
// double click for as long as the server action is still running.
export const PendingActionButton = ({
    children,
    ...props
}: PendingActionButtonProps) => {
    const { pending } = useFormStatus();

    return (
        <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
            {children}
        </Button>
    );
};
