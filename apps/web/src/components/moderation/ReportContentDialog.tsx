'use client';

import { useState } from 'react';

import { Flag } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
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
    const formState = useDialogForm({
        action,
        schema: createContentReportSchema,
        defaultFormValues: { reason: '', note: '' },
        open,
        setOpen,
    });
    const { form, pending } = formState;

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
            formState={formState}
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
