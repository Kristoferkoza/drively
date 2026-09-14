'use client';

import { useActionState } from 'react';

import { EyeOff } from 'lucide-react';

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

    return (
        <form action={formAction}>
            <input type="hidden" name="schoolSlug" value={schoolSlug} />
            <input type="hidden" name="slotUuid" value={slotUuid} />
            <Button
                type="submit"
                size="sm"
                variant="ghost"
                icon={EyeOff}
                iconClassName="size-3.5"
                disabled={pending}
                className={compact ? 'h-7 px-2 text-xs' : undefined}
            >
                Ukryj
            </Button>
        </form>
    );
};
