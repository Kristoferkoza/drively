'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CalendarClock, Car, Clock, Info, Send } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { cn } from '@/lib/cn';
import { formatDate, formatDay } from '@/lib/formatters/date';
import { myCourseRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import type {
    MyCourse,
    MyCourseLessonSlot,
    MyCourseLessonSlotDay,
    MyCourseLessonSlots,
} from '../lib/schemas';

const initialState: FormState = { success: false };
const LESSON_DURATION_OPTIONS = [60, 90, 120] as const;
const VISIBLE_SLOT_LIMIT = 6;

interface VisibleSlot {
    day: MyCourseLessonSlotDay;
    slot: MyCourseLessonSlot;
}

interface CourseLessonBookingCardProps {
    course: MyCourse;
    slots: MyCourseLessonSlots | null;
    selectedDurationMinutes: number;
    reserveAction: (prev: FormState, formData: FormData) => Promise<FormState>;
}

const countSlots = (days: MyCourseLessonSlotDay[]) =>
    days.reduce((total, day) => total + day.slots.length, 0);

const getVisibleSlots = (days: MyCourseLessonSlotDay[]): VisibleSlot[] =>
    days
        .flatMap((day) => day.slots.map((slot) => ({ day, slot })))
        .slice(0, VISIBLE_SLOT_LIMIT);

const formatDayLabel = (date: string) =>
    `${formatDay(date)}, ${formatDate(date)}`;

const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;

    const hours = minutes / 60;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
};

const formatPracticeUnits = (units: number) =>
    `${new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(units)} h`;

const getDurationHref = (courseUuid: string, durationMinutes: number) =>
    `${myCourseRoutes.detailsBooking.format({ courseUuid })}?czas=${durationMinutes}`;

const BookingHint = ({ children }: { children: React.ReactNode }) => (
    <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-xl p-4 text-sm">
        <Info
            className="text-primary mt-0.5 size-4 shrink-0"
            aria-hidden="true"
        />
        <p>{children}</p>
    </div>
);

const SlotReservationForm = ({
    courseUuid,
    visibleSlot,
    pending,
    formAction,
}: {
    courseUuid: string;
    visibleSlot: VisibleSlot;
    pending: boolean;
    formAction: (formData: FormData) => void;
}) => {
    const { day, slot } = visibleSlot;

    return (
        <form action={formAction} className="h-full">
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input
                type="hidden"
                name="bookableSlotUuid"
                value={slot.bookableSlotUuid}
            />

            <Button
                type="submit"
                variant="outline"
                disabled={pending}
                className="hover:border-primary/60 hover:bg-primary/5 h-full w-full flex-col items-stretch gap-3 p-4 text-left"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <p className="text-foreground truncate text-sm font-bold">
                            {formatDayLabel(day.date)}
                        </p>
                        <IconText icon={Clock} size="sm" className="gap-1">
                            {slot.startTime}-{slot.endTime}
                        </IconText>
                    </div>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Send
                            className="text-primary size-4 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                </div>

                <IconText
                    icon={Car}
                    size="sm"
                    className="text-muted-foreground gap-1"
                >
                    {slot.vehicleName}
                </IconText>
            </Button>
        </form>
    );
};

export const CourseLessonBookingCard = ({
    course,
    slots,
    selectedDurationMinutes,
    reserveAction,
}: CourseLessonBookingCardProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        reserveAction,
        initialState,
    );

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    if (course.status !== 'ACTIVE') return null;

    const instructorAssigned = Boolean(course.instructor.assigned);
    const visibleSlots = slots ? getVisibleSlots(slots.days) : [];
    const availableSlotsCount = slots ? countSlots(slots.days) : 0;
    const hasEnoughPracticeUnits = slots
        ? slots.bookablePracticeUnits >= slots.durationPracticeUnits
        : true;

    return (
        <Card>
            <CardHeader>
                <IconText icon={CalendarClock} iconTone="primary">
                    <CardTitle>Umów jazdę</CardTitle>
                </IconText>
                <CardDescription>
                    Rezerwujesz konkretny slot przygotowany przez instruktora,
                    bez ręcznego wybierania godziny.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label="Długość jazdy"
                >
                    {LESSON_DURATION_OPTIONS.map((durationMinutes) => {
                        const active =
                            durationMinutes === selectedDurationMinutes;

                        return (
                            <Link
                                key={durationMinutes}
                                href={getDurationHref(
                                    course.uuid,
                                    durationMinutes,
                                )}
                                aria-current={active ? 'true' : undefined}
                                className={cn(
                                    'focus-ring rounded-full px-4 py-1.5 text-xs font-bold transition',
                                    active
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {formatDuration(durationMinutes)}
                            </Link>
                        );
                    })}
                </div>

                {!instructorAssigned ? (
                    <BookingHint>
                        Szkoła musi najpierw przypisać instruktora do kursu. Gdy
                        tylko to zrobi, zobaczysz tutaj wolne terminy jazd.
                    </BookingHint>
                ) : !slots ? (
                    <BookingHint>
                        Nie udało się pobrać wolnych terminów. Spróbuj ponownie
                        później albo skontaktuj się ze szkołą.
                    </BookingHint>
                ) : !hasEnoughPracticeUnits ? (
                    <BookingHint>
                        Pozostało{' '}
                        {formatPracticeUnits(slots.bookablePracticeUnits)} jazd
                        w kursie, a wybrana długość wymaga{' '}
                        {formatPracticeUnits(slots.durationPracticeUnits)}.
                        Wybierz krótszą jazdę albo skontaktuj się ze szkołą.
                    </BookingHint>
                ) : visibleSlots.length === 0 ? (
                    <BookingHint>
                        Brak przygotowanych terminów w najbliższym okresie.
                        Zmień długość jazdy albo poproś szkołę o wystawienie
                        dodatkowych slotów.
                    </BookingHint>
                ) : (
                    <>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-muted-foreground">
                                Znaleziono
                            </span>
                            <span className="bg-primary/10 text-primary rounded-full px-3 py-1 font-bold">
                                {availableSlotsCount} terminów
                            </span>
                            <span className="text-muted-foreground">
                                dla jazdy{' '}
                                {formatDuration(selectedDurationMinutes)}
                            </span>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                            {visibleSlots.map((visibleSlot) => (
                                <SlotReservationForm
                                    key={visibleSlot.slot.bookableSlotUuid}
                                    courseUuid={course.uuid}
                                    visibleSlot={visibleSlot}
                                    pending={pending}
                                    formAction={formAction}
                                />
                            ))}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
};
