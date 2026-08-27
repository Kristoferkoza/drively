'use client';

import { useState } from 'react';

import { Flag } from 'lucide-react';

import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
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

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    CONTENT_REPORT_REASON_OPTIONS,
    createContentReportSchema,
} from '@/lib/moderation/schemas';
import type { FormState } from '@/types/formState';

interface ReportContentDialogProps {
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
    title: string;
    description: string;
    triggerLabel?: string;
}

/**
 * Report form shared by reviews and chat messages (QA-STORE-005/D1): same
 * reason + optional note, only the bound server action differs per surface.
 */
export const ReportContentDialog = ({
    action,
    title,
    description,
    triggerLabel = 'Zgłoś',
}: ReportContentDialogProps) => {
    const [open, setOpen] = useState(false);
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: createContentReportSchema,
            defaultFormValues: { reason: '', note: '' },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset();
            setOpen(false);
        },
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" size="sm" variant="ghost" icon={Flag}>
                    {triggerLabel}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <SingleSelectFormField
                            control={form.control}
                            name="reason"
                            label="Powód zgłoszenia"
                            options={CONTENT_REPORT_REASON_OPTIONS}
                            showClearOption={false}
                            disabled={pending}
                        />

                        <TextareaFormField
                            control={form.control}
                            name="note"
                            label="Dodatkowy opis (opcjonalnie)"
                            maxLength={1000}
                            placeholder="Opisz, na czym polega naruszenie..."
                            disabled={pending}
                        />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={pending}
                                onClick={() => setOpen(false)}
                            >
                                Anuluj
                            </Button>
                            <Button type="submit" loading={pending}>
                                Wyślij zgłoszenie
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
