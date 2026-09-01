'use client';

import { useState } from 'react';

import { NotebookPen } from 'lucide-react';

import {
    DatePickerFormField,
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

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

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

/**
 * The learner's own note about a step the product cannot see.
 *
 * Kept visually distinct from what the school states: this is a note, and the
 * panel says so, because a note that looked like a document would be read as
 * one.
 */
export const DriverZoneDeclarationForm = ({
    kind,
    declarationUuid,
    happenedOn,
    note,
}: DriverZoneDeclarationFormProps) => {
    // eslint-disable-next-line security/detect-object-injection -- kind is the closed LearnerDeclarationKind union
    const label = DECLARATION_LABELS[kind];
    const [open, setOpen] = useState(false);
    // Without this the note lands in the database and the panel keeps showing
    // the old row until the next navigation, which reads as a failed save.
    const closeOnSuccess = useCloseDialogOnSuccess({ setOpen });

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: saveLearnerDeclarationAction,
            schema: learnerDeclarationFormSchema,
            defaultFormValues: {
                happenedOn: happenedOn ?? '',
                note: note ?? '',
            },
        });

    useFormStateToast(state, { onSuccess: closeOnSuccess });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={NotebookPen}
                >
                    {happenedOn ? 'Zmień notatkę' : label}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <DialogHeader>
                            <DialogTitle>{label}</DialogTitle>
                            <DialogDescription>
                                To Twoja notatka, a nie dokument w systemie
                                szkoły. Nie wpływa na to, czy szkoła zapisze Cię
                                na egzamin.
                            </DialogDescription>
                        </DialogHeader>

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

                        <DialogFooter>
                            {declarationUuid && (
                                <Button
                                    type="button"
                                    variant="destructive-outline"
                                    disabled={pending}
                                    onClick={() => {
                                        void deleteLearnerDeclarationAction(
                                            declarationUuid,
                                        ).then(closeOnSuccess);
                                    }}
                                >
                                    Usuń notatkę
                                </Button>
                            )}
                            <Button type="submit" loading={pending}>
                                Zapisz notatkę
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
