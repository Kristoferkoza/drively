import { useEffect, useMemo, type ReactNode } from 'react';

import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';

import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { drivingLessonTopicOptions } from '@/lib/lesson/topics';

import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';
import { LessonScheduleResourceFields } from './LessonScheduleResourceFields';
import { LessonScheduleStudentFields } from './LessonScheduleStudentFields';
import { getLessonSourceCategory } from './lesson-schedule-defaults';
import {
    getMatchingLessonInstructors,
    getMatchingLessonVehicles,
} from './lesson-schedule-options';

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
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
    children?: (state: LessonScheduleFieldsState) => ReactNode;
}

export const LessonScheduleFields = ({
    form,
    options,
    lesson,
    children,
}: LessonScheduleFieldsProps) => {
    const selectedLessonSourceKey =
        useWatch({
            control: form.control,
            name: 'lessonSourceKey',
        }) ?? '';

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
    const hasInstructor = lesson
        ? Boolean(lesson.instructorUuid)
        : instructorOptions.length > 0;
    const canSubmit =
        Boolean(selectedLessonSourceKey) &&
        hasInstructor &&
        vehicleOptions.length > 0;

    useEffect(() => {
        form.setValue('category', selectedCategory);

        if (!lesson) {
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
    }, [form, instructorOptions, lesson, selectedCategory, vehicleOptions]);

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
