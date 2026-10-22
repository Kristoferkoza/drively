'use client';

import { useEffect, useMemo, type ReactNode } from 'react';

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

import { SCHOOL_HOURS_WARNING_COPY } from '@/lib/availability';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { drivingLessonTopicOptions } from '@/lib/lesson/topics';

import { StudentNoAccountNotice } from '../../../kursanci/components/StudentNoAccountNotice';
import { parseLessonSourceKey } from '../../lib/lesson-source';
import {
    LESSON_DURATION_MINUTES,
    type LessonScheduleFormData,
    type LessonScheduleFormInput,
} from '../../lib/schemas';
import { useSchoolHoursWarning } from '../../lib/use-school-hours-warning';
import { LessonAvailableSlotsPicker } from './LessonAvailableSlotsPicker';
import { LessonScheduleResourceFields } from './LessonScheduleResourceFields';
import { LessonScheduleStudentFields } from './LessonScheduleStudentFields';
import { getLessonSourceCategory } from './lesson-schedule-defaults';
import {
    getMatchingLessonInstructors,
    getMatchingLessonVehicles,
} from './lesson-schedule-options';
import { useLessonResourceDefaults } from './use-lesson-resource-defaults';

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
    schoolSlug: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
    forceStudentConfirmation?: boolean;
    lockInstructor?: boolean;
    /** Offers the invitation beside the no-account warning, `students:manage` only. */
    canInviteStudents?: boolean;
    children?: (state: LessonScheduleFieldsState) => ReactNode;
}

export const LessonScheduleFields = ({
    form,
    schoolSlug,
    options,
    lesson,
    forceStudentConfirmation = false,
    lockInstructor = false,
    canInviteStudents = false,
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

    const proposesDate =
        useWatch({
            control: form.control,
            name: 'requiresStudentConfirmation',
        }) || forceStudentConfirmation;
    const selectedSource = parseLessonSourceKey(selectedLessonSourceKey);
    // Only a course learner can be one the school entered; a balance buyer signed up.
    const learnerWithoutAccount =
        selectedSource?.type === 'course'
            ? options.students.find(
                  (student) =>
                      student.uuid === selectedSource.uuid &&
                      !student.accountActivated,
              )
            : undefined;

    const lessonDate = useWatch({ control: form.control, name: 'lessonDate' });
    const startTime = useWatch({ control: form.control, name: 'startTime' });
    const durationMinutes = useWatch({
        control: form.control,
        name: 'durationMinutes',
    });

    const duration = Number(durationMinutes);
    const schoolHoursWarning = useSchoolHoursWarning(
        schoolSlug,
        typeof lessonDate === 'string' &&
            typeof startTime === 'string' &&
            Number.isFinite(duration)
            ? { date: lessonDate, startTime, durationMinutes: duration }
            : null,
    );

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
    // Empty fields still submit, so the office reads which one is missing.
    const canSubmit =
        options.students.length + options.drivingHourBalances.length > 0 &&
        hasInstructor &&
        vehicleOptions.length > 0;

    useLessonResourceDefaults({
        form,
        category: selectedCategory,
        instructorOptions,
        vehicleOptions,
        keepInstructor: Boolean(lesson) || lockInstructor,
    });

    useEffect(() => {
        if (forceStudentConfirmation) {
            form.setValue('requiresStudentConfirmation', true);
        }
    }, [forceStudentConfirmation, form]);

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
                    schoolSlug={schoolSlug}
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
                    // A past date is never accepted by the backend here, and
                    // blocking it in the calendar spares the free-slot picker
                    // from explaining that the day already passed.
                    disablePastDates
                />

                <InputFormField
                    control={form.control}
                    name="durationMinutes"
                    label="Długość jazdy (min)"
                    type="number"
                    min={LESSON_DURATION_MINUTES.min}
                    max={LESSON_DURATION_MINUTES.max}
                    step={15}
                    required
                />

                <LessonAvailableSlotsPicker
                    form={form}
                    schoolSlug={schoolSlug}
                />

                <InputFormField
                    control={form.control}
                    name="startTime"
                    label="Godzina rozpoczęcia"
                    inputComponent={TimeInput}
                    required
                />

                {schoolHoursWarning && (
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
                )}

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

                {!lesson && !forceStudentConfirmation && (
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
                )}

                {!lesson && forceStudentConfirmation && (
                    <div className="bg-muted/40 text-muted-foreground rounded-lg p-3 text-sm sm:col-span-2">
                        Kursant dostanie powiadomienie i musi potwierdzić jazdę
                        najpóźniej 24 godziny przed startem. Do tego czasu
                        termin rezerwuje instruktora, kursanta i pojazd.
                    </div>
                )}

                {!lesson && proposesDate && learnerWithoutAccount && (
                    <StudentNoAccountNotice
                        schoolSlug={schoolSlug}
                        courseUuid={learnerWithoutAccount.uuid}
                        canInvite={canInviteStudents}
                        className="sm:col-span-2"
                    />
                )}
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
