'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { pluralizePl } from '@/utils/pluralize-pl';

import {
    deactivateSchoolVehicle,
    getVehicleUpcomingLessons,
} from '../lib/actions';
import type { VehicleUpcomingLesson } from '../lib/types';
import {
    describeAffectedLessons,
    formatUpcomingLessonLabel,
    getVehicleLessonsHref,
} from '../lib/upcoming-lesson-label';

interface DeactivateVehicleButtonProps {
    schoolSlug: string;
    vehicleUuid: string;
    scheduledLessonsCount: number;
    disabled?: boolean;
}

type AffectedLessonsState =
    | { status: 'idle' }
    | { status: 'loading' }
    | {
          status: 'loaded';
          lessons: VehicleUpcomingLesson[];
          totalCount: number;
      }
    | { status: 'error' };

const AffectedLessonsNote = ({
    schoolSlug,
    vehicleUuid,
    shown,
    totalCount,
    scheduledLessonsCount,
}: {
    schoolSlug: string;
    vehicleUuid: string;
    shown: number;
    totalCount: number;
    scheduledLessonsCount: number;
}) => {
    const { truncated, noneVisible, scopeNarrowed } = describeAffectedLessons({
        shown,
        totalCount,
        scheduledLessonsCount,
    });

    return (
        <>
            {noneVisible && (
                <p className="text-xs">
                    Nie widzisz żadnej z nich w swoim zakresie uprawnień.
                </p>
            )}
            {!noneVisible && scopeNarrowed && (
                <p className="text-xs">
                    Lista obejmuje tylko jazdy w Twoim zakresie widoczności.
                </p>
            )}
            {truncated && (
                <div className="space-y-2 text-xs">
                    <p>
                        Pokazano {shown} z {totalCount}.
                    </p>
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={getVehicleLessonsHref(
                                schoolSlug,
                                vehicleUuid,
                            )}
                        >
                            Zobacz wszystkie w nadchodzących jazdach
                        </Link>
                    </Button>
                </div>
            )}
        </>
    );
};

const AffectedLessonsList = ({
    schoolSlug,
    vehicleUuid,
    scheduledLessonsCount,
    lessonsState,
}: {
    schoolSlug: string;
    vehicleUuid: string;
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
                {pluralizePl(scheduledLessonsCount, {
                    one: `jest zaplanowana ${scheduledLessonsCount} jazda. Przypisz do niej`,
                    few: `są zaplanowane ${scheduledLessonsCount} jazdy. Przypisz do nich`,
                    many: `jest zaplanowanych ${scheduledLessonsCount} jazd. Przypisz do nich`,
                })}{' '}
                inny pojazd:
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
                    // Its own scroll area: a vehicle with a hundred lessons
                    // otherwise pushes the dialog's buttons off the screen.
                    <div
                        role="region"
                        tabIndex={0}
                        aria-label="Zaplanowane jazdy na tym pojeździe"
                        className="focus-visible:focus-ring max-h-40 overflow-y-auto"
                    >
                        <ul className="list-disc space-y-1 pl-4 text-xs">
                            {lessonsState.lessons.map((lesson) => (
                                <li key={lesson.uuid}>
                                    {formatUpcomingLessonLabel(lesson)}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

            {lessonsState.status === 'loaded' && (
                <AffectedLessonsNote
                    schoolSlug={schoolSlug}
                    vehicleUuid={vehicleUuid}
                    shown={lessonsState.lessons.length}
                    totalCount={lessonsState.totalCount}
                    scheduledLessonsCount={scheduledLessonsCount}
                />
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
                    ? {
                          status: 'loaded',
                          lessons: result.lessons,
                          totalCount: result.totalCount,
                      }
                    : { status: 'error' },
            );
        });
    };

    // Retiring a vehicle pulls it out of the fleet and can collide with lessons
    // already booked on it, so it asks first rather than acting on a single
    // click (DESIGN.md: a destructive action names its effect and confirms).
    return (
        <ConfirmDialog
            variant="destructive"
            onOpenChange={handleOpenChange}
            trigger={
                <Button
                    type="button"
                    variant="destructive-outline"
                    size="sm"
                    disabled={disabled || pending}
                >
                    Wycofaj
                    {pending && <Spinner />}
                </Button>
            }
            title="Wycofać pojazd z floty?"
            description={
                <div className="space-y-3 text-left">
                    <p>
                        Pojazd dostanie status „Wycofany” i zniknie z listy do
                        wyboru przy planowaniu nowych jazd. Zostanie widoczny w
                        tabeli floty z tym statusem.
                    </p>
                    <AffectedLessonsList
                        schoolSlug={schoolSlug}
                        vehicleUuid={vehicleUuid}
                        scheduledLessonsCount={scheduledLessonsCount}
                        lessonsState={lessonsState}
                    />
                </div>
            }
            confirmLabel="Wycofaj pojazd"
            onConfirm={() => {
                startTransition(async () => {
                    const result = await deactivateSchoolVehicle(
                        schoolSlug,
                        vehicleUuid,
                    );
                    if (result.success) {
                        toast.success(
                            result.message ?? 'Pojazd został wycofany.',
                        );
                        router.refresh();
                    } else {
                        toast.error(
                            result.message ?? 'Nie udało się wycofać pojazdu.',
                        );
                    }
                });
            }}
        />
    );
};
