'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';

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
import { Spinner } from '@/components/ui/spinner';

import { getLastFocused, pickOpener, restoreFocus } from './restore-focus';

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
    /** Left out when nothing can be confirmed yet: the dialog explains and closes. */
    confirmLabel?: ReactNode;
    /** Submits the form with this id, kept outside the portalled dialog so its action state survives the close. */
    form?: string;
    onConfirm?: () => void;
    /** The confirmation leads somewhere else instead of acting here. */
    confirmHref?: string;
    /** A request in flight: both buttons wait and the action shows it. */
    pending?: boolean;
    confirmDisabled?: boolean;
    contentClassName?: string;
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
    confirmHref,
    pending = false,
    confirmDisabled = false,
    contentClassName,
}: ConfirmDialogProps) => {
    const openerRef = useRef<HTMLElement | null>(null);

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            {trigger && (
                <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
            )}
            <AlertDialogContent
                variant={variant}
                className={contentClassName}
                // Focus has not moved in yet, so this is whoever opened it.
                onOpenAutoFocus={() => {
                    const active = document.activeElement;
                    openerRef.current = pickOpener(
                        active instanceof HTMLElement ? active : null,
                        document.body,
                        getLastFocused(),
                    );
                }}
                onCloseAutoFocus={(event) => {
                    if (!trigger) restoreFocus(event, openerRef.current);
                }}
            >
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription asChild>
                        <div className="w-full">{description}</div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        {cancelLabel}
                    </AlertDialogCancel>
                    {confirmLabel && confirmHref && (
                        <AlertDialogAction asChild>
                            <Link href={confirmHref}>{confirmLabel}</Link>
                        </AlertDialogAction>
                    )}
                    {confirmLabel && !confirmHref && (
                        <AlertDialogAction
                            type={form ? 'submit' : undefined}
                            form={form}
                            onClick={onConfirm}
                            disabled={pending || confirmDisabled}
                        >
                            {pending && <Spinner />}
                            {confirmLabel}
                        </AlertDialogAction>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
