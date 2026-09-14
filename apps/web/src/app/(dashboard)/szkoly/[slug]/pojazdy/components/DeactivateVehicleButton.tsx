'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatDate } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    deactivateSchoolVehicle,
    getVehicleUpcomingLessons,
} from '../lib/actions';
import type { VehicleUpcomingLesson } from '../lib/types';

interface DeactivateVehicleButtonProps {
    schoolSlug: string;
    vehicleUuid: string;
    scheduledLessonsCount: number;
    disabled?: boolean;
}

type AffectedLessonsState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'loaded'; lessons: VehicleUpcomingLesson[] }
    | { status: 'error' };

const getLessonLabel = (lesson: VehicleUpcomingLesson) =>
    `${formatDate(lesson.date)}, ${lesson.startTime}-${lesson.endTime} (${lesson.studentName})`;

const AffectedLessonsList = ({
    scheduledLessonsCount,
    lessonsState,
}: {
    scheduledLessonsCount: number;
    lessonsState: AffectedLessonsState;
}) => {
    if (scheduledLessonsCount === 0) {
        return (
            <p className="text-muted-foreground">
                Na tym pojeździe nie ma obecnie zaplanowanych jazd.
            </p>
        );
    }

    return (
        <div className="bg-destructive/10 text-danger-text space-y-2 rounded-md p-3">
            <p className="font-bold">
                Na tym pojeździe{' '}
                {formatCountPl(scheduledLessonsCount, {
                    one: 'jest zaplanowana jazda',
                    few: 'są zaplanowane jazdy',
                    many: 'jest zaplanowanych jazd',
                })}
                . Przypisz do nich inny pojazd:
            </p>

            {lessonsState.status === 'loading' && (
                <Spinner className="size-4" />
            )}

            {lessonsState.status === 'error' && (
                <p className="text-xs">
                    Nie udało się pobrać listy jazd. Sprawdź je ręcznie w
                    nadchodzących jazdach po wycofaniu pojazdu.
                </p>
            )}

            {lessonsState.status === 'loaded' &&
                lessonsState.lessons.length > 0 && (
                    <ul className="list-disc space-y-1 pl-4 text-xs">
                        {lessonsState.lessons.map((lesson) => (
                            <li key={lesson.uuid}>{getLessonLabel(lesson)}</li>
                        ))}
                    </ul>
                )}

            {lessonsState.status === 'loaded' &&
                lessonsState.lessons.length < scheduledLessonsCount && (
                    <p className="text-xs">
                        {lessonsState.lessons.length === 0
                            ? 'Nie widzisz żadnej z nich w swoim zakresie uprawnień.'
                            : 'Powyższa lista może nie obejmować wszystkich jazd w Twoim zakresie widoczności.'}{' '}
                        Pełną listę sprawdzisz w nadchodzących jazdach.
                    </p>
                )}
        </div>
    );
};

export const DeactivateVehicleButton = ({
    schoolSlug,
    vehicleUuid,
    scheduledLessonsCount,
    disabled = false,
}: DeactivateVehicleButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [, startLessonsTransition] = useTransition();
    const [lessonsState, setLessonsState] = useState<AffectedLessonsState>({
        status: 'idle',
    });

    const handleOpenChange = (open: boolean) => {
        if (!open || scheduledLessonsCount === 0) return;
        if (
            lessonsState.status === 'loading' ||
            lessonsState.status === 'loaded'
        )
            return;

        setLessonsState({ status: 'loading' });
        startLessonsTransition(async () => {
            const result = await getVehicleUpcomingLessons(
                schoolSlug,
                vehicleUuid,
            );
            setLessonsState(
                result.success
                    ? { status: 'loaded', lessons: result.lessons }
                    : { status: 'error' },
            );
        });
    };

    // Retiring a vehicle pulls it out of the fleet and can collide with lessons
    // already booked on it, so it asks first rather than acting on a single
    // click (DESIGN.md: a destructive action names its effect and confirms).
    return (
        <AlertDialog onOpenChange={handleOpenChange}>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={disabled || pending}
                >
                    Wycofaj
                    {pending && <Spinner />}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Wycofać pojazd z floty?</AlertDialogTitle>
                    <AlertDialogDescription asChild>
                        <div className="space-y-3 text-left">
                            <p>
                                Pojazd dostanie status „Wycofany” i zniknie z
                                listy do wyboru przy planowaniu nowych jazd.
                                Zostanie widoczny w tabeli floty z tym statusem.
                            </p>
                            <AffectedLessonsList
                                scheduledLessonsCount={scheduledLessonsCount}
                                lessonsState={lessonsState}
                            />
                        </div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={() => {
                            startTransition(async () => {
                                const result = await deactivateSchoolVehicle(
                                    schoolSlug,
                                    vehicleUuid,
                                );
                                if (result.success) {
                                    toast.success(
                                        result.message ??
                                            'Pojazd został wycofany.',
                                    );
                                    router.refresh();
                                } else {
                                    toast.error(
                                        result.message ??
                                            'Nie udało się wycofać pojazdu.',
                                    );
                                }
                            });
                        }}
                    >
                        Wycofaj pojazd
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
