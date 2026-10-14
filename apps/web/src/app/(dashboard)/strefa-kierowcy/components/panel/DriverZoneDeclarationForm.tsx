'use client';

import { useState } from 'react';

import { NotebookPen } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EntityFormDialog } from '@/components/entity';
import {
    DatePickerFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';

import { useDialogForm } from '@/hooks/use-dialog-form';

import {
    deleteLearnerDeclarationAction,
    saveLearnerDeclarationAction,
} from '../../lib/actions/declarations';
import {
    DECLARATION_LABELS,
    learnerDeclarationFormSchema,
    type LearnerDeclarationKind,
} from '../../lib/schemas';

interface DriverZoneDeclarationFormProps {
    kind: LearnerDeclarationKind;
    /** Present when a note already exists, so it can also be withdrawn. */
    declarationUuid?: string;
    /** Prefilled when the learner is correcting a date they gave before. */
    happenedOn?: string;
    note?: string;
}

/** Visually distinct from what the school states: a note that looks like a document is read as one. */
export const DriverZoneDeclarationForm = ({
    kind,
    declarationUuid,
    happenedOn,
    note,
}: DriverZoneDeclarationFormProps) => {
    // eslint-disable-next-line security/detect-object-injection -- kind is the closed LearnerDeclarationKind union
    const label = DECLARATION_LABELS[kind];
    const [open, setOpen] = useState(false);
    const formState = useDialogForm({
        action: saveLearnerDeclarationAction,
        schema: learnerDeclarationFormSchema,
        defaultFormValues: {
            happenedOn: happenedOn ?? '',
            note: note ?? '',
        },
        open,
        setOpen,
    });
    const { form, pending } = formState;

    return (
        <EntityFormDialog
            trigger={
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={NotebookPen}
                >
                    {happenedOn ? 'Zmień notatkę' : label}
                </Button>
            }
            title={label}
            description="To Twoja notatka, a nie dokument w systemie szkoły. Nie wpływa na to, czy szkoła zapisze Cię na egzamin."
            formState={formState}
            contentClassName="sm:max-w-lg"
        >
            <input type="hidden" name="kind" value={kind} />

            <DatePickerFormField
                control={form.control}
                name="happenedOn"
                label="Data"
            />

            <TextareaFormField
                control={form.control}
                name="note"
                label="Notatka (opcjonalnie)"
                rows={3}
                maxLength={500}
                placeholder="Np. urząd na Marszałkowskiej, numer sprawy 123/2026."
            />

            {/* Its own footer: withdrawing the note is a second action beside saving it. */}
            <DialogFooter sticky>
                {declarationUuid && (
                    <ConfirmDialog
                        trigger={
                            <Button
                                type="button"
                                variant="destructive-outline"
                                disabled={pending}
                            >
                                Usuń notatkę
                            </Button>
                        }
                        variant="destructive"
                        title="Usunąć notatkę?"
                        description="Notatka i jej data znikną z Twojej listy. Tej operacji nie można cofnąć."
                        confirmLabel="Usuń notatkę"
                        onConfirm={() => {
                            void deleteLearnerDeclarationAction(
                                declarationUuid,
                            ).then(() => setOpen(false));
                        }}
                    />
                )}
                <Button type="submit" loading={pending}>
                    Zapisz notatkę
                </Button>
            </DialogFooter>
        </EntityFormDialog>
    );
};
