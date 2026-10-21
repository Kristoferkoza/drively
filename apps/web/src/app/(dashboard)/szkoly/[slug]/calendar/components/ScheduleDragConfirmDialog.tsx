'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { AvailabilityDateException } from '@/lib/availability';
import type { WeeklyAvailability } from '@/lib/time';

import {
    createMyAvailabilityDateExceptionsAction,
    updateMyAvailabilityAction,
} from '../../lib/actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/date-exception-helpers';
import {
    buildDateExceptionsFormData,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
} from '../../szkola/moj-grafik/components/date-exceptions/date-exception-planning';
import { findDateExceptionBlocker } from '../lib/lesson-conflict-preview';
import {
    buildScheduleDragSubmission,
    buildWeeklyAvailabilityFormData,
} from '../lib/schedule-drag';
import { DragConfirmDialog } from './DragConfirmDialog';

interface ScheduleDragConfirmDialogProps {
    schoolSlug: string;
    draft: ScheduleCalendarEventDraft | null;
    weeklyAvailability: WeeklyAvailability | null;
    dateExceptions: AvailabilityDateException[];
    onClose: () => void;
}

export const ScheduleDragConfirmDialog = ({
    schoolSlug,
    draft,
    weeklyAvailability,
    dateExceptions,
    onClose,
}: ScheduleDragConfirmDialogProps) => {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [activeAction, setActiveAction] = useState<
        'weekly' | 'oneTime' | null
    >(null);

    if (!draft || !weeklyAvailability) return null;

    const stopPending = () => {
        setPending(false);
        setActiveAction(null);
    };

    const submitWeekly = async () => {
        setPending(true);
        setActiveAction('weekly');

        const submission = buildScheduleDragSubmission({
            draft,
            choice: 'weekly',
            weeklyAvailability,
        });

        if (submission.kind !== 'weekly') {
            stopPending();
            return;
        }

        const formData = buildWeeklyAvailabilityFormData(
            schoolSlug,
            submission.weeklyAvailability,
        );
        const state = await updateMyAvailabilityAction(
            { success: false },
            formData,
        );

        stopPending();

        if (state.success) {
            toast.success('Zaktualizowano tygodniowy grafik.');
            onClose();
            router.refresh();
        } else {
            toast.error(
                state.message ??
                    'Nie udało się zapisać grafiku. Spróbuj ponownie za chwilę.',
            );
        }
    };

    const submitOneTime = async () => {
        setPending(true);
        setActiveAction('oneTime');

        const submission = buildScheduleDragSubmission({
            draft,
            choice: 'oneTime',
            weeklyAvailability,
        });

        if (submission.kind !== 'exceptions') {
            stopPending();
            return;
        }

        const newExceptions: EditableAvailabilityDateException[] =
            submission.exceptions.map((payload) => ({
                date: payload.date,
                from: payload.from,
                to: payload.to,
                isAvailable: payload.isAvailable,
                note: payload.note,
            }));

        const blocker = await findDateExceptionBlocker({
            schoolSlug,
            exceptions: mergeDateExceptions(
                normalizeEditableDateExceptions(dateExceptions),
                newExceptions,
            ),
            lessonConflictMessage:
                'Nie można skrócić grafiku, bo w tym czasie jest zaplanowana jazda. Najpierw przełóż lub odwołaj jazdę.',
        });

        if (blocker) {
            stopPending();
            toast.error(blocker);
            return;
        }

        // Only the new exceptions are sent; the merged set existed for the preview.
        const state = await createMyAvailabilityDateExceptionsAction(
            { success: false },
            buildDateExceptionsFormData(schoolSlug, newExceptions),
        );

        stopPending();

        if (state.success) {
            toast.success('Zapisano zmianę na ten tydzień.');
            onClose();
            router.refresh();
        } else {
            toast.error(
                state.message ??
                    'Nie udało się zapisać wyjątku. Spróbuj ponownie za chwilę.',
            );
        }
    };

    return (
        <DragConfirmDialog
            title="Zmiana grafiku"
            description="Wybierz, czy zmiana dotyczy tego tygodnia, czy każdego tygodnia."
            draft={draft}
            pending={pending}
            onClose={onClose}
            actions={
                <>
                    <Button
                        variant="outline"
                        onClick={submitOneTime}
                        disabled={pending}
                    >
                        {pending && activeAction === 'oneTime' && <Spinner />}
                        Tylko w tym tygodniu
                    </Button>
                    <Button onClick={submitWeekly} disabled={pending}>
                        {pending && activeAction === 'weekly' && <Spinner />}
                        Co tydzień
                    </Button>
                </>
            }
        />
    );
};
