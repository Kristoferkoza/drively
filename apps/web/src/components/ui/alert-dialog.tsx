'use client';

import * as React from 'react';

import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

type AlertDialogVariant = 'default' | 'destructive';

const AlertDialogVariantContext =
    React.createContext<AlertDialogVariant>('default');

function useAlertDialogVariant() {
    return React.useContext(AlertDialogVariantContext);
}

const AlertDialog = ({
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) => {
    return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
};

const AlertDialogTrigger = ({
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) => {
    return (
        <AlertDialogPrimitive.Trigger
            data-slot="alert-dialog-trigger"
            {...props}
        />
    );
};

const AlertDialogPortal = ({
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) => {
    return (
        <AlertDialogPrimitive.Portal
            data-slot="alert-dialog-portal"
            {...props}
        />
    );
};

const AlertDialogOverlay = ({
    className,
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) => {
    return (
        <AlertDialogPrimitive.Overlay
            data-slot="alert-dialog-overlay"
            className={cn(
                'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
                className,
            )}
            {...props}
        />
    );
};

const AlertDialogContent = ({
    className,
    size = 'default',
    variant = 'default',
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
    size?: 'default' | 'sm';
    variant?: AlertDialogVariant;
}) => {
    return (
        <AlertDialogVariantContext.Provider value={variant}>
            <AlertDialogPortal>
                <AlertDialogOverlay />
                <AlertDialogPrimitive.Content
                    data-slot="alert-dialog-content"
                    data-size={size}
                    data-variant={variant}
                    className={cn(
                        // QA-DESIGN-043: centred with translate-y-[-50%] and no
                        // height limit, this does not overflow, it gets cut off
                        // at both ends with no way back (a 320px window put the
                        // confirm/cancel buttons entirely off-screen, with the
                        // page itself scroll-locked behind the overlay). Same
                        // cap-plus-scroll fix already applied to DialogContent.
                        'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 group/alert-dialog-content fixed top-[50%] left-[50%] z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 overflow-y-auto rounded-lg border p-6 shadow-lg duration-200 data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-lg',
                        className,
                    )}
                    {...props}
                />
            </AlertDialogPortal>
        </AlertDialogVariantContext.Provider>
    );
};

const AlertDialogHeader = ({
    className,
    ...props
}: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="alert-dialog-header"
            className={cn(
                'grid grid-rows-[auto_1fr] place-items-center gap-2 text-center sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left',
                className,
            )}
            {...props}
        />
    );
};

const AlertDialogFooter = ({
    className,
    ...props
}: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="alert-dialog-footer"
            className={cn(
                'flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
                className,
            )}
            {...props}
        />
    );
};

const AlertDialogTitle = ({
    className,
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) => {
    const variant = useAlertDialogVariant();

    return (
        <AlertDialogPrimitive.Title
            data-slot="alert-dialog-title"
            data-variant={variant}
            className={cn(
                'font-heading flex items-center gap-2 text-xl font-bold',
                variant === 'destructive' && 'text-danger-text',
                variant === 'default' && 'text-foreground',
                className,
            )}
            {...props}
        />
    );
};

const AlertDialogDescription = ({
    className,
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) => {
    return (
        <AlertDialogPrimitive.Description
            data-slot="alert-dialog-description"
            className={className}
            {...props}
        />
    );
};

const AlertDialogAction = ({
    className,
    variant,
    size = 'sm',
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action> &
    Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) => {
    const dialogVariant = useAlertDialogVariant();

    const resolvedVariant =
        variant ??
        (dialogVariant === 'destructive' ? 'destructive' : 'default');

    return (
        <Button variant={resolvedVariant} size={size} asChild>
            <AlertDialogPrimitive.Action
                data-slot="alert-dialog-action"
                className={cn(className)}
                {...props}
            />
        </Button>
    );
};

const AlertDialogCancel = ({
    className,
    variant = 'outline',
    size = 'sm',
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> &
    Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) => {
    return (
        <Button variant={variant} size={size} asChild>
            <AlertDialogPrimitive.Cancel
                data-slot="alert-dialog-cancel"
                className={cn(className)}
                {...props}
            />
        </Button>
    );
};

export {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
};
