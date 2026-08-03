'use client';

import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { cn } from '@/lib/cn';

import { Spinner } from './spinner';

/**
 * Drively toast renderer based on Sonner.
 */
export const Toaster = ({ ...props }: ToasterProps) => (
    <Sonner
        containerAriaLabel="Powiadomienia"
        position="top-right"
        closeButton
        toastOptions={{
            unstyled: true,
            classNames: {
                toast: cn(
                    'relative pointer-events-auto',
                    'flex items-start gap-3',
                    'rounded-lg border shadow-lg',
                    'px-4 py-3 pr-12',
                    'w-[min(20rem,calc(100vw-1.5rem))]',
                    'bg-card text-foreground border-border',
                ),
                loader: cn(
                    '!static !inset-auto !top-auto !left-auto !right-auto !bottom-auto',
                    '!transform-none !translate-x-0 !translate-y-0',
                ),

                title: 'font-bold',
                description: 'text-sm',

                closeButton: cn(
                    'absolute end-3 top-3 rounded-md p-1',
                    'text-current/70 hover:text-current',
                    'focus-visible:focus-ring',
                ),

                info: 'bg-info text-info-foreground border-border',
                loading: 'bg-info text-info-foreground border-border',
                success: 'bg-green-600 text-white border-transparent',
                warning: 'bg-warning text-warning-foreground border-border',
                error: 'bg-destructive text-white border-transparent',
            },
        }}
        icons={{
            info: <Info className="size-6 shrink-0" aria-hidden="true" />,
            loading: <Spinner className="size-6 shrink-0" aria-hidden="true" />,
            success: (
                <CheckCircle2 className="size-6 shrink-0" aria-hidden="true" />
            ),
            warning: (
                <TriangleAlert className="size-6 shrink-0" aria-hidden="true" />
            ),
            error: <XCircle className="size-6 shrink-0" aria-hidden="true" />,
            close: <X className="size-4 shrink-0" aria-label="Zamknij" />,
        }}
        {...props}
    />
);
