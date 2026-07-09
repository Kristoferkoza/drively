'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { NoticeBox } from '@/components/NoticeBox';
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

import type { SchoolAvailability } from '@/lib/availability';
import { isTimeHHmm, timeToMinutes } from '@/lib/time/utils';

import { getSchoolHoursAction } from '../../lekcje/lib/actions';
import {
    SCHOOL_HOURS_WARNING_COPY,
    getSchoolHoursWarning,
} from '../../lekcje/lib/school-hours-warning';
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
    const draftKey = draft
        ? `${draft.event.uuid}:${draft.newStartTime}:${draft.newEndTime}`
        : 'none';
    const [needsAvailabilityState, setNeedsAvailabilityState] = useState({
        draftKey,
        value: false,
    });
    const needsAvailability =
        needsAvailabilityState.draftKey === draftKey
            ? needsAvailabilityState.value
            : false;
    const setNeedsAvailability = (value: boolean) => {
        setNeedsAvailabilityState({ draftKey, value });
    };
    const [schoolHours, setSchoolHours] = useState<SchoolAvailability | null>(
        null,
    );

    useEffect(() => {
        let active = true;
        void getSchoolHoursAction(schoolUuid).then((hours) => {
            if (active) setSchoolHours(hours);
        });
        return () => {
            active = false;
        };
    }, [schoolUuid]);

    // Miekkie ostrzezenie o godzinach szkoly - takie samo jak w formularzu
    // planowania. Nie blokuje przeniesienia, tylko sygnalizuje.
    const schoolHoursWarning = useMemo(() => {
        if (!schoolHours || !draft) return null;
        const startTime = draft.newStartTime.slice(0, 5);
        const endTime = draft.newEndTime.slice(0, 5);
        if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) return null;
        return getSchoolHoursWarning({
            weekly: schoolHours.schoolAvailability,
            exceptions: schoolHours.schoolDateExceptions,
            date: draft.event.date,
            startTime,
            durationMinutes: timeToMinutes(endTime) - timeToMinutes(startTime),
        });
    }, [schoolHours, draft]);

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

                {!needsAvailability && schoolHoursWarning ? (
                    <NoticeBox
                        variant="warning"
                        size="sm"
                        title={
                            SCHOOL_HOURS_WARNING_COPY[schoolHoursWarning.kind]
                        }
                        description={
                            schoolHoursWarning.note
                                ? `${schoolHoursWarning.note} · Możesz przenieść mimo to.`
                                : 'Możesz przenieść mimo to.'
                        }
                    />
                ) : null}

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
