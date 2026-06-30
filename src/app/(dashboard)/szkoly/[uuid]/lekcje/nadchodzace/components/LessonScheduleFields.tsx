'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';

import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { NoticeBox } from '@/components/NoticeBox';
import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';

import type { SchoolAvailability } from '@/lib/availability';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { drivingLessonTopicOptions } from '@/lib/lesson/topics';

import { getSchoolHoursAction } from '../../lib/actions';
import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';
import {
    getSchoolHoursWarning,
    type SchoolHoursWarningKind,
} from '../../lib/school-hours-warning';
import { LessonAvailableSlotsPicker } from './LessonAvailableSlotsPicker';
import { LessonScheduleResourceFields } from './LessonScheduleResourceFields';
import { LessonScheduleStudentFields } from './LessonScheduleStudentFields';
import { getLessonSourceCategory } from './lesson-schedule-defaults';
import {
    getMatchingLessonInstructors,
    getMatchingLessonVehicles,
} from './lesson-schedule-options';

const SCHOOL_HOURS_WARNING_COPY: Record<SchoolHoursWarningKind, string> = {
    outside_hours: 'Termin poza godzinami pracy szkoły.',
    closure: 'Szkoła zamknięta w tym czasie.',
    closed_day: 'Szkoła zwykle zamknięta tego dnia.',
};

type LessonScheduleForm = UseFormReturn<
    LessonScheduleFormInput,
    unknown,
    LessonScheduleFormData
>;

interface LessonScheduleFieldsState {
    canSubmit: boolean;
}

interface LessonScheduleFieldsProps {
    form: LessonScheduleForm;
    schoolUuid: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
    forceStudentConfirmation?: boolean;
    lockInstructor?: boolean;
    children?: (state: LessonScheduleFieldsState) => ReactNode;
}

export const LessonScheduleFields = ({
    form,
    schoolUuid,
    options,
    lesson,
    forceStudentConfirmation = false,
    lockInstructor = false,
    children,
}: LessonScheduleFieldsProps) => {
    const selectedLessonSourceKey =
        useWatch({
            control: form.control,
            name: 'lessonSourceKey',
        }) ?? '';
    const selectedInstructorUuid =
        useWatch({
            control: form.control,
            name: 'instructorUuid',
        }) ?? '';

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

    const lessonDate = useWatch({ control: form.control, name: 'lessonDate' });
    const startTime = useWatch({ control: form.control, name: 'startTime' });
    const durationMinutes = useWatch({
        control: form.control,
        name: 'durationMinutes',
    });

    const schoolHoursWarning = useMemo(() => {
        if (
            !schoolHours ||
            typeof lessonDate !== 'string' ||
            typeof startTime !== 'string'
        ) {
            return null;
        }
        const duration = Number(durationMinutes);
        if (!Number.isFinite(duration)) return null;
        return getSchoolHoursWarning({
            weekly: schoolHours.schoolAvailability,
            exceptions: schoolHours.schoolDateExceptions,
            date: lessonDate,
            startTime,
            durationMinutes: duration,
        });
    }, [schoolHours, lessonDate, startTime, durationMinutes]);

    const selectedCategory = getLessonSourceCategory(
        options,
        selectedLessonSourceKey,
        lesson?.category ?? 'B',
    );

    const instructorOptions = useMemo(
        () => getMatchingLessonInstructors(options, selectedCategory),
        [options, selectedCategory],
    );
    const vehicleOptions = useMemo(
        () => getMatchingLessonVehicles(options, selectedCategory),
        [options, selectedCategory],
    );
    const lockedInstructor = lockInstructor
        ? options.instructors.find(
              (instructor) => instructor.uuid === selectedInstructorUuid,
          )
        : undefined;
    const hasInstructor = lesson
        ? Boolean(lesson.instructorUuid)
        : lockInstructor
          ? Boolean(lockedInstructor?.categories.includes(selectedCategory))
          : instructorOptions.length > 0;
    const canSubmit =
        Boolean(selectedLessonSourceKey) &&
        hasInstructor &&
        vehicleOptions.length > 0;

    useEffect(() => {
        form.setValue('category', selectedCategory);

        if (forceStudentConfirmation) {
            form.setValue('requiresStudentConfirmation', true);
        }

        if (!lesson && !lockInstructor) {
            const currentInstructorUuid = form.getValues('instructorUuid');
            if (
                !instructorOptions.some(
                    (instructor) => instructor.uuid === currentInstructorUuid,
                )
            ) {
                form.setValue(
                    'instructorUuid',
                    instructorOptions[0]?.uuid ?? '',
                    {
                        shouldValidate: true,
                    },
                );
            }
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
    }, [
        forceStudentConfirmation,
        form,
        instructorOptions,
        lesson,
        lockInstructor,
        selectedCategory,
        vehicleOptions,
    ]);

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <LessonScheduleStudentFields
                    form={form}
                    options={options}
                    lesson={lesson}
                />

                <LessonScheduleResourceFields
                    form={form}
                    selectedCategory={selectedCategory}
                    instructorOptions={instructorOptions}
                    vehicleOptions={vehicleOptions}
                    lesson={lesson}
                    lockInstructor={lockInstructor}
                    lockedInstructor={lockedInstructor}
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
                    name="durationMinutes"
                    label="Długość jazdy"
                    type="number"
                    min={30}
                    max={240}
                    step={15}
                    required
                />

                <LessonAvailableSlotsPicker
                    form={form}
                    schoolUuid={schoolUuid}
                />

                <InputFormField
                    control={form.control}
                    name="startTime"
                    label="Godzina rozpoczęcia"
                    inputComponent={TimeInput}
                    required
                />

                {schoolHoursWarning ? (
                    <NoticeBox
                        variant="warning"
                        size="sm"
                        className="sm:col-span-2"
                        title={
                            SCHOOL_HOURS_WARNING_COPY[schoolHoursWarning.kind]
                        }
                        description={
                            schoolHoursWarning.note
                                ? `${schoolHoursWarning.note} · Możesz zaplanować mimo to.`
                                : 'Możesz zaplanować mimo to.'
                        }
                    />
                ) : null}

                <SingleSelectFormField
                    control={form.control}
                    name="topic"
                    label="Temat jazdy"
                    options={drivingLessonTopicOptions}
                    placeholder="Wybierz temat jazdy"
                    required
                />

                <InputFormField
                    control={form.control}
                    name="startLocation"
                    label="Lokalizacja startu"
                    placeholder="np. plac manewrowy, WORD albo ustalony punkt"
                />

                {!lesson && !forceStudentConfirmation ? (
                    <CheckboxFormField
                        control={form.control}
                        name="requiresStudentConfirmation"
                        label="Wyślij jako propozycję terminu"
                        description={
                            <>
                                Kursant dostanie powiadomienie i musi
                                potwierdzić jazdę najpóźniej 24 godziny przed
                                startem. Do tego czasu termin rezerwuje
                                instruktora, kursanta i pojazd.
                            </>
                        }
                        className="bg-muted/40 border-0 sm:col-span-2"
                    />
                ) : null}

                {!lesson && forceStudentConfirmation ? (
                    <div className="bg-muted/40 text-muted-foreground rounded-2xl p-3 text-sm sm:col-span-2">
                        Kursant dostanie powiadomienie i musi potwierdzić jazdę
                        najpóźniej 24 godziny przed startem. Do tego czasu
                        termin rezerwuje instruktora, kursanta i pojazd.
                    </div>
                ) : null}
            </div>

            <TextareaFormField
                control={form.control}
                name="startLocationNote"
                label="Notatka dojazdu"
                placeholder="np. gdzie dokładnie kursant ma czekać"
                textareaClassName="min-h-20"
            />

            {children?.({ canSubmit })}
        </>
    );
};
