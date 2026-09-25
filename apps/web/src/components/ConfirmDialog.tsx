'use client';

import type { ReactNode } from 'react';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ConfirmDialogProps {
    /** The control that opens the dialog; left out when the caller drives `open`. */
    trigger?: ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    variant?: 'default' | 'destructive';
    title: ReactNode;
    /** Names the consequence; block content such as a list is allowed. */
    description: ReactNode;
    cancelLabel?: string;
    confirmLabel: ReactNode;
    /** Submits the form with this id, kept outside the portalled dialog so its action state survives the close. */
    form?: string;
    onConfirm?: () => void;
}

// An action that cannot be taken back asks first, and says what it will do.
export const ConfirmDialog = ({
    trigger,
    open,
    onOpenChange,
    variant,
    title,
    description,
    cancelLabel = 'Anuluj',
    confirmLabel,
    form,
    onConfirm,
}: ConfirmDialogProps) => (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
        {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
        <AlertDialogContent variant={variant}>
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                <AlertDialogDescription asChild>
                    <div>{description}</div>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
                <AlertDialogAction
                    type={form ? 'submit' : undefined}
                    form={form}
                    onClick={onConfirm}
                >
                    {confirmLabel}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
);
