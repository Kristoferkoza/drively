'use client';

import { useEffect, useState } from 'react';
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

import { rescheduleLessonByDrag } from '../lib/drag-reschedule-action';

interface LessonDragConfirmDialogProps {
    schoolUuid: string;
    draft: ScheduleCalendarEventDraft | null;
    onClose: () => void;
}

// Lekcje serializowane są w czasie lokalnym (Europe/Warsaw); wysyłamy naiwny
// znacznik czasu bez offsetu, tak jak buildLessonDateTimeRange w schemas.ts.
// Konwersja przez Date/.toISOString() przeliczyłaby czas wg strefy przeglądarki.
const toLocalDateTime = (date: string, time: string): string =>
    `${date}T${time.length === 5 ? `${time}:00` : time}`;

export const LessonDragConfirmDialog = ({
    schoolUuid,
    draft,
    onClose,
}: LessonDragConfirmDialogProps) => {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [needsAvailability, setNeedsAvailability] = useState(false);

    useEffect(() => {
        setNeedsAvailability(false);
    }, [draft]);

    if (!draft) return null;

    const isConfirmed = draft.event.status === 'scheduled';

    const submit = async (extendAvailability: boolean) => {
        setPending(true);
        const result = await rescheduleLessonByDrag({
            schoolUuid,
            lessonUuid: draft.event.uuid,
            startsAt: toLocalDateTime(draft.event.date, draft.newStartTime),
            endsAt: toLocalDateTime(draft.event.date, draft.newEndTime),
            requiresStudentConfirmation: isConfirmed,
            extendAvailability,
        });
        setPending(false);

        if (result.status === 'success') {
            toast.success(
                isConfirmed
                    ? 'Wysłano kursantowi nową propozycję terminu.'
                    : 'Zmieniono termin jazdy.',
            );
            onClose();
            router.refresh();
            return;
        }
        if (result.status === 'needs_availability') {
            setNeedsAvailability(true);
            return;
        }
        toast.error(result.message);
    };

    return (
        <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {needsAvailability
                            ? 'Termin poza Twoją dostępnością'
                            : 'Potwierdź zmianę terminu'}
                    </DialogTitle>
                    <DialogDescription>
                        {needsAvailability
                            ? 'Ten termin wykracza poza dostępność instruktora. Dodać tu jednorazową dostępność i przenieść jazdę?'
                            : isConfirmed
                              ? 'To potwierdzona jazda - obecny termin zostanie anulowany, a kursant dostanie nową propozycję do potwierdzenia.'
                              : 'Zaktualizujesz oczekującą propozycję i ponownie powiadomisz kursanta.'}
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
                    {needsAvailability ? (
                        <Button onClick={() => submit(true)} disabled={pending}>
                            {pending ? <Spinner /> : null}
                            Dodaj dostępność i przenieś
                        </Button>
                    ) : (
                        <Button
                            onClick={() => submit(false)}
                            disabled={pending}
                        >
                            {pending ? <Spinner /> : null}
                            Potwierdź zmianę
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
