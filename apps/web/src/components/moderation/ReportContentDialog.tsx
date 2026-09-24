'use client';

import { useState } from 'react';

import { Flag } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import {
    CONTENT_REPORT_REASON_OPTIONS,
    createContentReportSchema,
} from '@/lib/moderation/schemas';
import type { FormState } from '@/types/form-state';

interface ReportContentDialogProps {
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
    title: string;
    description: string;
    triggerLabel?: string;
}

/** Shared by reviews and chat messages: only the bound server action differs per surface. */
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
        <EntityFormDialog
            trigger={
                <Button type="button" size="sm" variant="ghost" icon={Flag}>
                    {triggerLabel}
                </Button>
            }
            title={title}
            description={description}
            submitLabel="Wyślij zgłoszenie"
            contentClassName="sm:max-w-md"
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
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
        </EntityFormDialog>
    );
};
