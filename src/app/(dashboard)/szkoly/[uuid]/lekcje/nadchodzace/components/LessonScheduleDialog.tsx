'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarPlus, Edit } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { FormControlGroup } from '@/components/form-controls';
import { SingleSelect } from '@/components/select';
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
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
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
                        <FormControlGroup
                            id="enrollmentUuid"
                            label="Kursant"
                            error={fieldErrors.enrollmentUuid}
                            className="sm:col-span-2"
                        >
                            <SingleSelect
                                id="enrollmentUuid"
                                name="enrollmentUuid"
                                label="Kursant"
                                showLabel={false}
                                options={options.students.map((student) => ({
                                    value: student.uuid,
                                    label: `${student.name} · kat. ${student.category} · ${student.email}`,
                                }))}
                                value={selectedEnrollmentUuid}
                                onValueChange={setSelectedEnrollmentUuid}
                                aria-invalid={Boolean(
                                    fieldErrors.enrollmentUuid,
                                )}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="instructorUuid"
                            label="Instruktor"
                            error={
                                fieldErrors.instructorUuid ??
                                (!hasMatchingInstructor
                                    ? `Dodaj instruktora z kategorią ${selectedCategory}.`
                                    : undefined)
                            }
                        >
                            <SingleSelect
                                key={`instructor-${selectedCategory}`}
                                id="instructorUuid"
                                name="instructorUuid"
                                label="Instruktor"
                                showLabel={false}
                                options={instructorOptions.map(
                                    (instructor) => ({
                                        value: instructor.uuid,
                                        label: instructor.name,
                                    }),
                                )}
                                defaultValue={
                                    lesson?.instructorUuid ??
                                    instructorOptions[0]?.uuid ??
                                    ''
                                }
                                placeholder={`Brak instruktora dla kat. ${selectedCategory}`}
                                disabled={!hasMatchingInstructor}
                                aria-invalid={Boolean(
                                    fieldErrors.instructorUuid,
                                )}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="vehicleUuid"
                            label="Pojazd"
                            error={
                                fieldErrors.vehicleUuid ??
                                (!hasMatchingVehicle
                                    ? `Dodaj aktywny pojazd z kategorią ${selectedCategory}.`
                                    : undefined)
                            }
                        >
                            <SingleSelect
                                key={`vehicle-${selectedCategory}`}
                                id="vehicleUuid"
                                name="vehicleUuid"
                                label="Pojazd"
                                showLabel={false}
                                options={vehicleOptions.map((vehicle) => ({
                                    value: vehicle.uuid,
                                    label: `${vehicle.name} · kat. ${vehicle.category}`,
                                }))}
                                defaultValue={
                                    lesson?.vehicleUuid ??
                                    vehicleOptions[0]?.uuid ??
                                    ''
                                }
                                placeholder={`Brak pojazdu dla kat. ${selectedCategory}`}
                                disabled={!hasMatchingVehicle}
                                aria-invalid={Boolean(fieldErrors.vehicleUuid)}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="lessonDate"
                            label="Data"
                            error={fieldErrors.startsAt}
                        >
                            <DatePicker
                                id="lessonDate"
                                name="lessonDate"
                                defaultValue={lessonDate}
                                placeholder="Wybierz datę jazdy"
                                aria-invalid={Boolean(fieldErrors.startsAt)}
                                required
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="startTime"
                            label="Godzina rozpoczęcia"
                            error={fieldErrors.startsAt}
                        >
                            <Input
                                id="startTime"
                                name="startTime"
                                type="time"
                                defaultValue={startTime}
                                aria-invalid={Boolean(fieldErrors.startsAt)}
                                required
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="durationMinutes"
                            label="Długość jazdy"
                            error={fieldErrors.endsAt}
                        >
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
                        </FormControlGroup>

                        <FormControlGroup
                            id="practiceUnits"
                            label="Jednostki praktyki"
                            error={fieldErrors.practiceUnits}
                        >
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
                        </FormControlGroup>
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={pending || !canSubmit}>
                            {pending && <Spinner />}
                            {lesson ? 'Zmień termin' : 'Zaplanuj'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
