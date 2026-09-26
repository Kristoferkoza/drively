'use client';

import { useActionState } from 'react';

import { EyeOff } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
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
            <ConfirmDialog
                trigger={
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
                }
                title="Ukryć ten wolny termin?"
                description="Termin zniknie z dostępnych do rezerwacji. Kursanci przestaną go widzieć od razu."
                confirmLabel="Ukryj termin"
                form={formId}
            />
        </>
    );
};
