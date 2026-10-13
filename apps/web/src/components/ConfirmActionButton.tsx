'use client';

import type { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { ConfirmDialog } from './ConfirmDialog';

// A small outlined action that asks before it runs. The button and the dialog's
// confirm share one label, so the answer names the click that opened the question.
export const ConfirmActionButton = ({
    title,
    description,
    confirmLabel,
    icon,
    pending,
    onConfirm,
    variant,
}: {
    title: string;
    description: string;
    confirmLabel: string;
    icon: LucideIcon;
    pending?: boolean;
    onConfirm: () => void;
    /** `destructive` when the answer deletes, revokes, cancels or locks. */
    variant?: 'default' | 'destructive';
}) => (
    <ConfirmDialog
        variant={variant}
        trigger={
            <Button
                type="button"
                variant="outline"
                size="sm"
                icon={icon}
                loading={pending}
            >
                {confirmLabel}
            </Button>
        }
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        onConfirm={onConfirm}
    />
);
