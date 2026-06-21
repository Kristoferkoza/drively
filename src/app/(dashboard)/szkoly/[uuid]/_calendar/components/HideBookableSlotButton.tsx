'use client';

import { useActionState } from 'react';

import { EyeOff } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import { hideBookableSlotAction } from '../lib/actions';

const initialState: FormState = { success: false };

interface HideBookableSlotButtonProps {
    schoolUuid: string;
    slotUuid: string;
    compact?: boolean;
}

export const HideBookableSlotButton = ({
    schoolUuid,
    slotUuid,
    compact = false,
}: HideBookableSlotButtonProps) => {
    const [state, formAction, pending] = useActionState(
        hideBookableSlotAction,
        initialState,
    );

    useFormStateToast(state);

    return (
        <form action={formAction}>
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            <input type="hidden" name="slotUuid" value={slotUuid} />
            <Button
                type="submit"
                size="sm"
                variant="ghost"
                disabled={pending}
                className={compact ? 'h-7 px-2 text-xs' : undefined}
            >
                <EyeOff className="size-3.5" aria-hidden="true" />
                Ukryj
            </Button>
        </form>
    );
};
