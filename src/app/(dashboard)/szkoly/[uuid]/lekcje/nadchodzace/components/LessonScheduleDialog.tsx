'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarPlus, Edit } from 'lucide-react';
import { useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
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
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategoryCode } from '@/lib/category';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import { createLessonAction, rescheduleLessonAction } from '../../lib/actions';
import {
    lessonScheduleSchema,
    type LessonScheduleFormInput,
} from '../../lib/schemas';

interface LessonScheduleDialogProps {
    schoolUuid: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
}

const formatDateInputValue = (date: Date): string =>
    date.toISOString().slice(0, 10);
const formatTimeInputValue = (time: string): string => time.slice(0, 5);

const getStudentCategory = (
    options: LessonSchedulingOptions,
    enrollmentUuid: string,
    fallback: LicenseCategoryCode = 'B',
): LicenseCategoryCode => {
    return (
        options.students.find((student) => student.uuid === enrollmentUuid)
            ?.category ?? fallback
    );
};

const getInstructorUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    preferredUuid?: string | null,
): string => {
    const matchingInstructors = options.instructors.filter((instructor) =>
        instructor.categories.includes(category),
    );

    if (
        preferredUuid &&
        matchingInstructors.some(
            (instructor) => instructor.uuid === preferredUuid,
        )
    ) {
        return preferredUuid;
    }

    return matchingInstructors[0]?.uuid ?? '';
};

const getVehicleUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    preferredUuid?: string | null,
): string => {
    const matchingVehicles = options.vehicles.filter(
        (vehicle) => vehicle.category === category,
    );

    if (
        preferredUuid &&
        matchingVehicles.some((vehicle) => vehicle.uuid === preferredUuid)
    ) {
        return preferredUuid;
    }

    return matchingVehicles[0]?.uuid ?? '';
};

const getDefaultLessonValues = (
    schoolUuid: string,
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
): LessonScheduleFormInput => {
    const enrollmentUuid =
        lesson?.courseEnrollmentUuid ?? options.students[0]?.uuid ?? '';
    const category = getStudentCategory(
        options,
        enrollmentUuid,
        lesson?.category ?? 'B',
    );

    return {
        schoolUuid,
        ...(lesson ? { lessonUuid: lesson.uuid } : {}),
        enrollmentUuid,
        instructorUuid: getInstructorUuid(
            options,
            category,
            lesson?.instructorUuid,
        ),
        vehicleUuid: getVehicleUuid(options, category, lesson?.vehicleUuid),
        category,
        lessonDate: lesson ? formatDateInputValue(lesson.date) : '',
        startTime: lesson ? formatTimeInputValue(lesson.startTime) : '10:00',
        durationMinutes: 90,
        practiceUnits: lesson?.practiceUnits ?? 1,
    };
};

export const LessonScheduleDialog = ({
    schoolUuid,
    options,
    lesson,
}: LessonScheduleDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const action = lesson ? rescheduleLessonAction : createLessonAction;
    const defaultFormValues = useMemo(
        () => getDefaultLessonValues(schoolUuid, options, lesson),
        [lesson, options, schoolUuid],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: lessonScheduleSchema,
            defaultFormValues,
        });

    const selectedEnrollmentUuid =
        useWatch({
            control: form.control,
            name: 'enrollmentUuid',
        }) ?? '';

    const selectedCategory = getStudentCategory(
        options,
        selectedEnrollmentUuid,
        lesson?.category ?? 'B',
    );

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
    const hasMatchingInstructor = instructorOptions.length > 0;
    const hasMatchingVehicle = vehicleOptions.length > 0;
    const canSubmit = hasMatchingInstructor && hasMatchingVehicle;
    const TriggerIcon = lesson ? Edit : CalendarPlus;

    useEffect(() => {
        if (!open) return;

        form.reset(defaultFormValues);
    }, [defaultFormValues, form, open]);

    useEffect(() => {
        form.setValue('category', selectedCategory);

        const currentInstructorUuid = form.getValues('instructorUuid');
        if (
            !instructorOptions.some(
                (instructor) => instructor.uuid === currentInstructorUuid,
            )
        ) {
            form.setValue('instructorUuid', instructorOptions[0]?.uuid ?? '', {
                shouldValidate: true,
            });
        }

        const currentVehicleUuid = form.getValues('vehicleUuid');
        if (
            !vehicleOptions.some(
                (vehicle) => vehicle.uuid === currentVehicleUuid,
            )
        ) {
            form.setValue('vehicleUuid', vehicleOptions[0]?.uuid ?? '', {
                shouldValidate: true,
            });
        }
    }, [form, instructorOptions, selectedCategory, vehicleOptions]);

    useEffect(() => {
        const fieldErrors = state.fieldErrors;
        if (!fieldErrors) return;

        if (fieldErrors.enrollmentUuid) {
            form.setError('enrollmentUuid', {
                type: 'server',
                message: fieldErrors.enrollmentUuid,
            });
        }
        if (fieldErrors.instructorUuid) {
            form.setError('instructorUuid', {
                type: 'server',
                message: fieldErrors.instructorUuid,
            });
        }
        if (fieldErrors.vehicleUuid) {
            form.setError('vehicleUuid', {
                type: 'server',
                message: fieldErrors.vehicleUuid,
            });
        }
        if (fieldErrors.startsAt) {
            form.setError('lessonDate', {
                type: 'server',
                message: fieldErrors.startsAt,
            });
        }
        if (fieldErrors.endsAt) {
            form.setError('durationMinutes', {
                type: 'server',
                message: fieldErrors.endsAt,
            });
        }
        if (fieldErrors.practiceUnits) {
            form.setError('practiceUnits', {
                type: 'server',
                message: fieldErrors.practiceUnits,
            });
        }
    }, [form, state.fieldErrors]);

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

                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-5"
                        noValidate
                    >
                        <input type="hidden" {...form.register('schoolUuid')} />
                        {lesson ? (
                            <input
                                type="hidden"
                                {...form.register('lessonUuid')}
                            />
                        ) : null}
                        <input type="hidden" {...form.register('category')} />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SingleSelectFormField
                                control={form.control}
                                name="enrollmentUuid"
                                label="Kursant"
                                className="sm:col-span-2"
                                options={options.students.map((student) => ({
                                    value: student.uuid,
                                    label: `${student.name} · kat. ${student.category} · ${student.email}`,
                                }))}
                                showClearOption={false}
                            />

                            <SingleSelectFormField
                                key={`instructor-${selectedCategory}`}
                                control={form.control}
                                name="instructorUuid"
                                label="Instruktor"
                                options={instructorOptions.map(
                                    (instructor) => ({
                                        value: instructor.uuid,
                                        label: instructor.name,
                                    }),
                                )}
                                placeholder={`Brak instruktora dla kat. ${selectedCategory}`}
                                disabled={!hasMatchingInstructor}
                                showClearOption={false}
                                description={
                                    !hasMatchingInstructor
                                        ? `Dodaj instruktora z kategorią ${selectedCategory}.`
                                        : undefined
                                }
                            />

                            <SingleSelectFormField
                                key={`vehicle-${selectedCategory}`}
                                control={form.control}
                                name="vehicleUuid"
                                label="Pojazd"
                                options={vehicleOptions.map((vehicle) => ({
                                    value: vehicle.uuid,
                                    label: `${vehicle.name} · kat. ${vehicle.category}`,
                                }))}
                                placeholder={`Brak pojazdu dla kat. ${selectedCategory}`}
                                disabled={!hasMatchingVehicle}
                                showClearOption={false}
                                description={
                                    !hasMatchingVehicle
                                        ? `Dodaj aktywny pojazd z kategorią ${selectedCategory}.`
                                        : undefined
                                }
                            />

                            <DatePickerFormField
                                control={form.control}
                                name="lessonDate"
                                label="Data"
                                placeholder="Wybierz datę jazdy"
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="startTime"
                                label="Godzina rozpoczęcia"
                                inputComponent={TimeInput}
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="durationMinutes"
                                label="Długość jazdy"
                                type="number"
                                min={30}
                                max={240}
                                step={15}
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="practiceUnits"
                                label="Jednostki praktyki"
                                type="number"
                                min={1}
                                max={10}
                                step={1}
                                required
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="submit"
                                disabled={pending || !canSubmit}
                            >
                                {pending && <Spinner />}
                                {lesson ? 'Zmień termin' : 'Zaplanuj'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
