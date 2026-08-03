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
import type { WeeklyAvailability } from '@/lib/time';

import {
    createMyAvailabilityDateExceptionsAction,
    previewMyAvailabilityDateExceptionsAction,
    updateMyAvailabilityAction,
} from '../../lib/availability-actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
} from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionPlanning';
import {
    buildScheduleDragSubmission,
    buildWeeklyAvailabilityFormData,
} from '../lib/schedule-drag';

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

    const submitWeekly = async () => {
        setPending(true);
        setActiveAction('weekly');

        const submission = buildScheduleDragSubmission({
            draft,
            choice: 'weekly',
            weeklyAvailability,
        });

        if (submission.kind !== 'weekly') {
            setPending(false);
            setActiveAction(null);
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

        setPending(false);
        setActiveAction(null);

        if (state.success) {
            toast.success('Zaktualizowano tygodniowy grafik.');
            onClose();
            router.refresh();
        } else {
            toast.error(state.message ?? 'Nie udało się zapisać grafiku.');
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
            setPending(false);
            setActiveAction(null);
            return;
        }

        // Convert ScheduleDateExceptionPayload[] to EditableAvailabilityDateException[]
        const newExceptions: EditableAvailabilityDateException[] =
            submission.exceptions.map((payload) => ({
                date: payload.date,
                from: payload.from,
                to: payload.to,
                isAvailable: payload.isAvailable,
                note: payload.note,
            }));

        // Preview: merge existing exceptions with new ones to detect lesson conflicts
        const merged = mergeDateExceptions(
            normalizeEditableDateExceptions(dateExceptions),
            newExceptions,
        );
        const preview = await previewMyAvailabilityDateExceptionsAction(
            buildDateExceptionsFormData(schoolSlug, merged),
        );

        if (preview.success === false) {
            setPending(false);
            setActiveAction(null);
            toast.error(preview.message);
            return;
        }

        if (preview.preview.hasLessonConflicts) {
            setPending(false);
            setActiveAction(null);
            toast.error(
                'Nie można skrócić grafiku - w tym czasie jest zaplanowana jazda. Najpierw przełóż lub odwołaj jazdę.',
            );
            return;
        }

        // Create: send only the new exceptions
        const state = await createMyAvailabilityDateExceptionsAction(
            { success: false },
            buildDateExceptionsFormData(schoolSlug, newExceptions),
        );

        setPending(false);
        setActiveAction(null);

        if (state.success) {
            toast.success('Zapisano zmianę na ten tydzień.');
            onClose();
            router.refresh();
        } else {
            toast.error(state.message ?? 'Nie udało się zapisać wyjątku.');
        }
    };

    return (
        <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zmiana grafiku</DialogTitle>
                    <DialogDescription>
                        Wybierz, czy zmiana dotyczy tego tygodnia, czy każdego
                        tygodnia.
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
                    <Button
                        variant="outline"
                        onClick={submitOneTime}
                        disabled={pending}
                    >
                        {pending && activeAction === 'oneTime' ? (
                            <Spinner />
                        ) : null}
                        Tylko w tym tygodniu
                    </Button>
                    <Button onClick={submitWeekly} disabled={pending}>
                        {pending && activeAction === 'weekly' ? (
                            <Spinner />
                        ) : null}
                        Co tydzień
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
