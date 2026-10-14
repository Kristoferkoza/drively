'use client';

import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import { Edit, Plus } from 'lucide-react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { cn } from '@/lib/cn';

interface EntityFormDialogProps<
    TFieldValues extends FieldValues,
    TTransformedValues = TFieldValues,
> {
    /** Editing an existing record picks the labels, the icon and the button. */
    isEditing?: boolean;
    /** Replaces the default add-or-edit button when a dialog opens from its own control. */
    trigger?: ReactNode;
    triggerRef?: RefObject<HTMLButtonElement | null>;
    /** Overrides the trigger text, which otherwise names the action. */
    triggerLabel?: string;
    createTriggerLabel?: string;
    title: string;
    description: string;
    /** Left out when the fields render their own footer, as the lesson scheduling dialogs do. */
    submitLabel?: string;
    /** What `useDialogForm` returns, passed whole. */
    formState: {
        open?: boolean;
        setOpen?: (open: boolean) => void;
        pending: boolean;
        form: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
        formRef: RefObject<HTMLFormElement | null>;
        handleSubmit: SubmitEventHandler<HTMLFormElement>;
    };
    contentClassName?: string;
    /** Dropped for a dialog whose only way out is the close button. */
    withCancel?: boolean;
    children: ReactNode;
}

// The shell every add-or-edit dialog shares: a trigger, a scrollable body, a
// footer whose submit button carries the pending state, and a question before
// a close drops unsaved edits (the close after a save bypasses it).
export const EntityFormDialog = <
    TFieldValues extends FieldValues,
    TTransformedValues = TFieldValues,
>({
    isEditing = false,
    trigger,
    triggerRef,
    triggerLabel,
    createTriggerLabel,
    title,
    description,
    submitLabel,
    formState: { open, setOpen, pending, form, formRef, handleSubmit },
    contentClassName,
    withCancel = true,
    children,
}: EntityFormDialogProps<TFieldValues, TTransformedValues>) => {
    const TriggerIcon = isEditing ? Edit : Plus;
    const { confirmDiscard, discardDialog } = useUnsavedChangesGuard(
        open === true && form.formState.isDirty,
    );
    const close = () => confirmDiscard(() => setOpen?.(false));

    return (
        <>
            {discardDialog}
            <Dialog
                open={open}
                onOpenChange={(nextOpen) =>
                    nextOpen ? setOpen?.(true) : close()
                }
            >
                <DialogTrigger asChild ref={triggerRef}>
                    {trigger ?? (
                        <Button
                            size="sm"
                            variant={isEditing ? 'outline' : 'default'}
                        >
                            <TriggerIcon
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {triggerLabel ??
                                (isEditing ? 'Edytuj' : createTriggerLabel)}
                        </Button>
                    )}
                </DialogTrigger>
                <DialogContent
                    className={cn(
                        'max-h-[90vh] overflow-y-auto sm:max-w-3xl',
                        contentClassName,
                    )}
                >
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>

                    <Form {...form}>
                        <form
                            method="post"
                            ref={formRef}
                            onSubmit={handleSubmit}
                            className="space-y-6"
                            noValidate
                        >
                            {children}

                            {submitLabel && (
                                <DialogFooter sticky>
                                    {withCancel && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            disabled={pending}
                                            onClick={close}
                                        >
                                            Anuluj
                                        </Button>
                                    )}
                                    <Button
                                        type="submit"
                                        className="w-full sm:w-auto"
                                        disabled={pending}
                                    >
                                        {submitLabel}
                                        {pending && <Spinner />}
                                    </Button>
                                </DialogFooter>
                            )}
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
};
