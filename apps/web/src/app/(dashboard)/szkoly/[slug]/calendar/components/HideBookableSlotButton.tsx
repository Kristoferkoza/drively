'use client';

import { useActionState } from 'react';

import { EyeOff } from 'lucide-react';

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
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { FormState } from '@/types/form-state';

import { hideBookableSlotAction } from '../lib/actions';

const initialState: FormState = { success: false };

interface HideBookableSlotButtonProps {
    schoolSlug: string;
    slotUuid: string;
    compact?: boolean;
}

export const HideBookableSlotButton = ({
    schoolSlug,
    slotUuid,
    compact = false,
}: HideBookableSlotButtonProps) => {
    const [state, formAction, pending] = useActionState(
        hideBookableSlotAction,
        initialState,
    );

    useFormStateToast(state);

    // One of these renders per slot, so the id carries the slot: a shared name
    // would point every confirm button at the first form on the page and hide
    // somebody else's term. The form stays outside the dialog so
    // `useActionState` survives the close.
    const formId = `hide-bookable-slot-${slotUuid}`;

    return (
        <>
            <form id={formId} action={formAction}>
                <input type="hidden" name="schoolSlug" value={schoolSlug} />
                <input type="hidden" name="slotUuid" value={slotUuid} />
            </form>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={EyeOff}
                        iconClassName="size-3.5"
                        disabled={pending}
                        className={compact ? 'h-7 px-2 text-xs' : undefined}
                    >
                        Ukryj
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Ukryć ten wolny termin?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Termin zniknie z dostępnych do rezerwacji. Kursanci
                            przestaną go widzieć od razu.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction type="submit" form={formId}>
                            Ukryj termin
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
