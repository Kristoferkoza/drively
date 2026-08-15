'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { rescheduleBookableSlotAction } from '../lib/actions';
import { DragConfirmDialog } from './DragConfirmDialog';

interface BookableSlotDragConfirmDialogProps {
    schoolSlug: string;
    draft: ScheduleCalendarEventDraft | null;
    onClose: () => void;
}

/**
 * Confirms a drag/resize of a bookable lesson slot and persists the new time via
 * the reschedule endpoint. The slot stays on its own day; only the hours change.
 */
export const BookableSlotDragConfirmDialog = ({
    schoolSlug,
    draft,
    onClose,
}: BookableSlotDragConfirmDialogProps) => {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    if (!draft) return null;

    const submit = async () => {
        setPending(true);

        const formData = new FormData();
        formData.set('schoolSlug', schoolSlug);
        formData.set('slotUuid', draft.event.uuid);
        formData.set('startTime', draft.newStartTime);
        formData.set('endTime', draft.newEndTime);

        const state = await rescheduleBookableSlotAction(
            { success: false },
            formData,
        );

        setPending(false);

        if (state.success) {
            toast.success('Zmieniono termin slotu rezerwacyjnego.');
            onClose();
            router.refresh();
        } else {
            toast.error(
                state.message ?? 'Nie udało się zmienić terminu slotu.',
            );
        }
    };

    return (
        <DragConfirmDialog
            title="Zmiana terminu slotu"
            description="Zmieniasz godziny slotu rezerwacyjnego w tym samym dniu."
            draft={draft}
            pending={pending}
            onClose={onClose}
            actions={
                <Button onClick={submit} disabled={pending}>
                    {pending && <Spinner />}
                    Zapisz
                </Button>
            }
        />
    );
};
