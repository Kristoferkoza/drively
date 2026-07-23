'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

import { rescheduleBookableSlotAction } from '../lib/actions';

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
        <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zmiana terminu slotu</DialogTitle>
                    <DialogDescription>
                        Zmieniasz godziny slotu rezerwacyjnego w tym samym dniu.
                    </DialogDescription>
                </DialogHeader>

                <div className="text-sm">
                    <p className="font-bold">{draft.event.title}</p>
                    <p className="text-muted-foreground">
                        {draft.event.startTime}-{draft.event.endTime}
                        {' → '}
                        <span className="text-foreground font-bold">
                            {draft.newStartTime}-{draft.newEndTime}
                        </span>
                    </p>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={pending}
                    >
                        Anuluj
                    </Button>
                    <Button onClick={submit} disabled={pending}>
                        {pending ? <Spinner /> : null}
                        Zapisz
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
