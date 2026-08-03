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

import type { AvailabilityDateException } from '@/lib/availability';

import {
    createMyAvailabilityDateExceptionsAction,
    deleteMyAvailabilityDateExceptionAction,
    previewMyAvailabilityDateExceptionsAction,
} from '../../lib/availability-actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
} from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionPlanning';
import { buildDateExceptionEditSubmission } from '../lib/schedule-drag';

interface DateExceptionDragConfirmDialogProps {
    schoolSlug: string;
    draft: ScheduleCalendarEventDraft | null;
    dateExceptions: AvailabilityDateException[];
    onClose: () => void;
}

/**
 * Confirms a drag/resize of the instructor's own date-exception block
 * (time off/unavailability or a one-off extra availability). The backend has no
 * single-exception PATCH, so the edit deletes the old exception and re-creates it
 * at the new range, preserving its kind, note and date.
 */
export const DateExceptionDragConfirmDialog = ({
    schoolSlug,
    draft,
    dateExceptions,
    onClose,
}: DateExceptionDragConfirmDialogProps) => {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    if (!draft) return null;

    const submit = async () => {
        setPending(true);

        const { removeUuid, create } = buildDateExceptionEditSubmission({
            draft,
        });

        const newException: EditableAvailabilityDateException = {
            date: create.date,
            from: create.from,
            to: create.to,
            isAvailable: create.isAvailable,
            note: create.note,
        };

        // Preview: merge existing exceptions (without the edited one) with the
        // new one to detect conflicts with scheduled lessons before saving.
        const remaining = normalizeEditableDateExceptions(
            dateExceptions,
        ).filter((exception) => exception.uuid !== removeUuid);
        const merged = mergeDateExceptions(remaining, [newException]);
        const preview = await previewMyAvailabilityDateExceptionsAction(
            buildDateExceptionsFormData(schoolSlug, merged),
        );

        if (preview.success === false) {
            setPending(false);
            toast.error(preview.message);
            return;
        }

        if (preview.preview.hasLessonConflicts) {
            setPending(false);
            toast.error(
                'Nie można zmienić tego wpisu - w tym czasie jest zaplanowana jazda. Najpierw przełóż lub odwołaj jazdę.',
            );
            return;
        }

        // Delete the old exception before creating the new one - the backend
        // rejects overlapping ranges, so new and old cannot coexist.
        const deleteFormData = new FormData();
        deleteFormData.set('schoolSlug', schoolSlug);
        deleteFormData.append('exceptionUuids', removeUuid);
        const deleteState = await deleteMyAvailabilityDateExceptionAction(
            { success: false },
            deleteFormData,
        );

        if (!deleteState.success) {
            setPending(false);
            toast.error(
                deleteState.message ?? 'Nie udało się zapisać zmiany wpisu.',
            );
            return;
        }

        const createState = await createMyAvailabilityDateExceptionsAction(
            { success: false },
            buildDateExceptionsFormData(schoolSlug, [newException]),
        );

        setPending(false);

        if (createState.success) {
            toast.success('Zapisano zmianę wpisu w grafiku.');
            onClose();
            router.refresh();
        } else {
            toast.error(
                createState.message ?? 'Nie udało się zapisać zmiany wpisu.',
            );
            // The old entry is already deleted - refresh to show the real state.
            router.refresh();
        }
    };

    return (
        <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zmiana wpisu w grafiku</DialogTitle>
                    <DialogDescription>
                        Zmieniasz godziny tego wpisu tylko w tym dniu. Aby dodać
                        lub usunąć wpisy, użyj strony grafiku.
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
