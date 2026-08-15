'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { AvailabilityDateException } from '@/lib/availability';

import {
    createMyAvailabilityDateExceptionsAction,
    deleteMyAvailabilityDateExceptionAction,
} from '../../lib/availability-actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
} from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionPlanning';
import { findDateExceptionBlocker } from '../lib/lesson-conflict-preview';
import { buildDateExceptionEditSubmission } from '../lib/schedule-drag';
import { DragConfirmDialog } from './DragConfirmDialog';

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

        // The edited exception is dropped from the set before the preview, so
        // the range it is leaving does not count as a conflict with itself.
        const remaining = normalizeEditableDateExceptions(
            dateExceptions,
        ).filter((exception) => exception.uuid !== removeUuid);
        const blocker = await findDateExceptionBlocker({
            schoolSlug,
            exceptions: mergeDateExceptions(remaining, [newException]),
            lessonConflictMessage:
                'Nie można zmienić tego wpisu - w tym czasie jest zaplanowana jazda. Najpierw przełóż lub odwołaj jazdę.',
        });

        if (blocker) {
            setPending(false);
            toast.error(blocker);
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
        <DragConfirmDialog
            title="Zmiana wpisu w grafiku"
            description="Zmieniasz godziny tego wpisu tylko w tym dniu. Aby dodać lub usunąć wpisy, użyj strony grafiku."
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
