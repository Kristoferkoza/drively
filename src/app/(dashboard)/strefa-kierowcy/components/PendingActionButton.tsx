'use client';

import type { ComponentProps } from 'react';

import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

type PendingActionButtonProps = Omit<
    ComponentProps<typeof Button>,
    'disabled' | 'type'
>;

// Przycisk submit dla prostych formularzy akcji wierszowych (wstrzymaj/usun):
// blokuje podwojne klikniecie, dopoki server action trwa.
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
