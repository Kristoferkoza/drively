'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarPlus, Edit } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    createLessonAction,
    rescheduleLessonAction,
    type LessonFormState,
} from '../../lib/actions';

const INITIAL_STATE: LessonFormState = { success: false };

interface LessonScheduleDialogProps {
    schoolUuid: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
}

const formatDateInputValue = (date: Date): string =>
    date.toISOString().slice(0, 10);
const formatTimeInputValue = (time: string): string => time.slice(0, 5);

const FieldError = ({ message }: { message?: string }) => {
    if (!message) return null;

    return <p className="text-destructive text-xs">{message}</p>;
};

export const LessonScheduleDialog = ({
    schoolUuid,
    options,
    lesson,
}: LessonScheduleDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [selectedEnrollmentUuid, setSelectedEnrollmentUuid] = useState(
        lesson?.courseEnrollmentUuid ?? options.students[0]?.uuid ?? '',
    );
    const [state, formAction, pending] = useActionState(
        lesson ? rescheduleLessonAction : createLessonAction,
        INITIAL_STATE,
    );

    const selectedStudent = useMemo(
        () =>
            options.students.find(
                (student) => student.uuid === selectedEnrollmentUuid,
            ),
        [options.students, selectedEnrollmentUuid],
    );
    const selectedCategory =
        selectedStudent?.category ?? lesson?.category ?? 'B';

    const instructorOptions = useMemo(
        () =>
            options.instructors.filter((instructor) =>
                instructor.categories.includes(selectedCategory),
            ),
        [options.instructors, selectedCategory],
    );
    const vehicleOptions = useMemo(
        () =>
            options.vehicles.filter(
                (vehicle) => vehicle.category === selectedCategory,
            ),
        [options.vehicles, selectedCategory],
    );
    const fieldErrors = state.fieldErrors ?? {};
    const hasMatchingInstructor = instructorOptions.length > 0;
    const hasMatchingVehicle = vehicleOptions.length > 0;
    const canSubmit = hasMatchingInstructor && hasMatchingVehicle;

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            setOpen(false);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    const lessonDate = lesson ? formatDateInputValue(lesson.date) : '';
    const startTime = lesson ? formatTimeInputValue(lesson.startTime) : '10:00';
    const durationMinutes = 90;
    const TriggerIcon = lesson ? Edit : CalendarPlus;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={lesson ? 'outline' : 'default'}>
                    <TriggerIcon className="size-4" aria-hidden="true" />
                    {lesson ? 'Zmień termin' : 'Zaplanuj jazdę'}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {lesson ? 'Zmień termin jazdy' : 'Zaplanuj jazdę'}
                    </DialogTitle>
                    <DialogDescription>
                        Wybierz kursanta, instruktora, pojazd i termin. Backend
                        sprawdzi konflikty kursanta, instruktora oraz pojazdu.
                    </DialogDescription>
                </DialogHeader>

                <form action={formAction} className="space-y-5">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    {lesson && (
                        <input
                            type="hidden"
                            name="lessonUuid"
                            value={lesson.uuid}
                        />
                    )}
                    <input
                        type="hidden"
                        name="category"
                        value={selectedCategory}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="enrollmentUuid">Kursant</Label>
                            <select
                                id="enrollmentUuid"
                                name="enrollmentUuid"
                                value={selectedEnrollmentUuid}
                                onChange={(event) =>
                                    setSelectedEnrollmentUuid(
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(
                                    fieldErrors.enrollmentUuid,
                                )}
                                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                {options.students.map((student) => (
                                    <option
                                        key={student.uuid}
                                        value={student.uuid}
                                    >
                                        {student.name} · kat. {student.category}{' '}
                                        · {student.email}
                                    </option>
                                ))}
                            </select>
                            <FieldError message={fieldErrors.enrollmentUuid} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="instructorUuid">Instruktor</Label>
                            <select
                                key={`instructor-${selectedCategory}`}
                                id="instructorUuid"
                                name="instructorUuid"
                                defaultValue={
                                    lesson?.instructorUuid ??
                                    instructorOptions[0]?.uuid ??
                                    ''
                                }
                                disabled={!hasMatchingInstructor}
                                aria-invalid={Boolean(
                                    fieldErrors.instructorUuid,
                                )}
                                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {!hasMatchingInstructor && (
                                    <option value="">
                                        Brak instruktora dla kat.{' '}
                                        {selectedCategory}
                                    </option>
                                )}
                                {instructorOptions.map((instructor) => (
                                    <option
                                        key={instructor.uuid}
                                        value={instructor.uuid}
                                    >
                                        {instructor.name}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                message={
                                    fieldErrors.instructorUuid ??
                                    (!hasMatchingInstructor
                                        ? `Dodaj instruktora z kategorią ${selectedCategory}.`
                                        : undefined)
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="vehicleUuid">Pojazd</Label>
                            <select
                                key={`vehicle-${selectedCategory}`}
                                id="vehicleUuid"
                                name="vehicleUuid"
                                defaultValue={
                                    lesson?.vehicleUuid ??
                                    vehicleOptions[0]?.uuid ??
                                    ''
                                }
                                disabled={!hasMatchingVehicle}
                                aria-invalid={Boolean(fieldErrors.vehicleUuid)}
                                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {!hasMatchingVehicle && (
                                    <option value="">
                                        Brak pojazdu dla kat. {selectedCategory}
                                    </option>
                                )}
                                {vehicleOptions.map((vehicle) => (
                                    <option
                                        key={vehicle.uuid}
                                        value={vehicle.uuid}
                                    >
                                        {vehicle.name} · kat. {vehicle.category}
                                    </option>
                                ))}
                            </select>
                            <FieldError
                                message={
                                    fieldErrors.vehicleUuid ??
                                    (!hasMatchingVehicle
                                        ? `Dodaj aktywny pojazd z kategorią ${selectedCategory}.`
                                        : undefined)
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="lessonDate">Data</Label>
                            <DatePicker
                                id="lessonDate"
                                name="lessonDate"
                                defaultValue={lessonDate}
                                placeholder="Wybierz datę jazdy"
                                aria-invalid={Boolean(fieldErrors.startsAt)}
                                required
                            />
                            <FieldError message={fieldErrors.startsAt} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="startTime">
                                Godzina rozpoczęcia
                            </Label>
                            <Input
                                id="startTime"
                                name="startTime"
                                type="time"
                                defaultValue={startTime}
                                aria-invalid={Boolean(fieldErrors.startsAt)}
                                required
                            />
                            <FieldError message={fieldErrors.startsAt} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="durationMinutes">
                                Długość jazdy
                            </Label>
                            <Input
                                id="durationMinutes"
                                name="durationMinutes"
                                type="number"
                                min={30}
                                max={240}
                                step={15}
                                defaultValue={durationMinutes}
                                aria-invalid={Boolean(fieldErrors.endsAt)}
                                required
                            />
                            <FieldError message={fieldErrors.endsAt} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="practiceUnits">
                                Jednostki praktyki
                            </Label>
                            <Input
                                id="practiceUnits"
                                name="practiceUnits"
                                type="number"
                                min={1}
                                max={10}
                                step={1}
                                defaultValue={lesson?.practiceUnits ?? 1}
                                aria-invalid={Boolean(
                                    fieldErrors.practiceUnits,
                                )}
                                required
                            />
                            <FieldError message={fieldErrors.practiceUnits} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={pending || !canSubmit}>
                            {pending && <Spinner className="size-4" />}
                            {lesson ? 'Zmień termin' : 'Zaplanuj'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
