'use client';

import { useActionState, useState } from 'react';

import { NotebookPen } from 'lucide-react';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import {
    deleteLearnerDeclarationAction,
    saveLearnerDeclarationAction,
} from '../../lib/actions/declarations';
import {
    DECLARATION_LABELS,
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

const INITIAL_STATE: FormState = { success: false, message: '' };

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
    const [state, formAction, pending] = useActionState(
        saveLearnerDeclarationAction,
        INITIAL_STATE,
    );

    const [open, setOpen] = useState(false);
    // Without this the note lands in the database and the panel keeps showing
    // the old row until the next navigation, which reads as a failed save.
    const closeOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useFormStateToast(state, { onSuccess: closeOnSuccess });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={NotebookPen}
                    className="max-sm:min-h-11"
                >
                    {happenedOn ? 'Zmień notatkę' : label}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <form action={formAction} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{label}</DialogTitle>
                        <DialogDescription>
                            To Twoja notatka, a nie dokument w systemie szkoły.
                            Nie wpływa na to, czy szkoła zapisze Cię na egzamin.
                        </DialogDescription>
                    </DialogHeader>

                    <input type="hidden" name="kind" value={kind} />

                    <div className="space-y-2">
                        <Label htmlFor={`happenedOn-${kind}`}>Data</Label>
                        <Input
                            id={`happenedOn-${kind}`}
                            name="happenedOn"
                            type="date"
                            defaultValue={happenedOn}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor={`note-${kind}`}>
                            Notatka (opcjonalnie)
                        </Label>
                        <Textarea
                            id={`note-${kind}`}
                            name="note"
                            rows={3}
                            maxLength={500}
                            defaultValue={note}
                            placeholder="Np. urząd na Marszałkowskiej, numer sprawy 123/2026."
                        />
                    </div>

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
            </DialogContent>
        </Dialog>
    );
};
