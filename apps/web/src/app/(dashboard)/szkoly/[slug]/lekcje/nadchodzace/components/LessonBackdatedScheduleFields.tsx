'use client';

import { useEffect, useMemo } from 'react';

import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { NoticeBox } from '@/components/NoticeBox';
import {
    DatePickerFormField,
    InputFormField,
    SearchableSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import { drivingLessonTopicOptions } from '@/lib/lesson/topics';

import type {
    BackdatedLessonScheduleFormData,
    BackdatedLessonScheduleFormInput,
} from '../../lib/schemas';
import { getLessonSourceCategory } from './lesson-schedule-defaults';
import {
    getLessonInstructorSelectOptions,
    getLessonSourceSelectOptions,
    getLessonVehicleSelectOptions,
    getMatchingLessonInstructors,
    getMatchingLessonVehicles,
    getVehicleComplianceWarning,
} from './lesson-schedule-options';

type BackdatedLessonScheduleForm = UseFormReturn<
    BackdatedLessonScheduleFormInput,
    unknown,
    BackdatedLessonScheduleFormData
>;

interface LessonBackdatedScheduleFieldsState {
    canSubmit: boolean;
}

interface LessonBackdatedScheduleFieldsProps {
    form: BackdatedLessonScheduleForm;
    options: LessonSchedulingOptions;
    children?: (state: LessonBackdatedScheduleFieldsState) => React.ReactNode;
}

/**
 * Fields for "Wpisz jazdę, która się odbyła" (QA-WEB-010): a deliberately
 * smaller sibling of `LessonScheduleFields`, not a variant of it - it never
 * edits an existing lesson, never sends a student a proposal to confirm, and
 * never shows free-slot availability (a "free hour" is a planning concept,
 * meaningless for a day that already passed). It adds a completion note
 * instead, because this form creates and completes the lesson in one step.
 */
export const LessonBackdatedScheduleFields = ({
    form,
    options,
    children,
}: LessonBackdatedScheduleFieldsProps) => {
    const selectedLessonSourceKey =
        useWatch({ control: form.control, name: 'lessonSourceKey' }) ?? '';

    const selectedCategory = getLessonSourceCategory(
        options,
        selectedLessonSourceKey,
    );

    const instructorOptions = useMemo(
        () => getMatchingLessonInstructors(options, selectedCategory),
        [options, selectedCategory],
    );
    const vehicleOptions = useMemo(
        () => getMatchingLessonVehicles(options, selectedCategory),
        [options, selectedCategory],
    );
    const selectedVehicleUuid = useWatch({
        control: form.control,
        name: 'vehicleUuid',
    });
    const selectedVehicle = vehicleOptions.find(
        (vehicle) => vehicle.uuid === selectedVehicleUuid,
    );
    const vehicleComplianceWarning =
        getVehicleComplianceWarning(selectedVehicle);
    const canSubmit =
        Boolean(selectedLessonSourceKey) &&
        instructorOptions.length > 0 &&
        vehicleOptions.length > 0;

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

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <input type="hidden" {...form.register('schoolSlug')} />
                <input type="hidden" {...form.register('category')} />

                <SingleSelectFormField
                    control={form.control}
                    name="lessonSourceKey"
                    label="Kursant lub saldo godzin"
                    description="Wybierz aktywny kurs albo kupione saldo jazd doszkalających."
                    options={getLessonSourceSelectOptions(options)}
                    showClearOption={false}
                />

                <SearchableSelectFormField
                    key={`instructor-${selectedCategory}`}
                    control={form.control}
                    name="instructorUuid"
                    label="Instruktor"
                    options={getLessonInstructorSelectOptions(
                        instructorOptions,
                    )}
                    placeholder={`Brak instruktora dla kat. ${selectedCategory}`}
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    disabled={instructorOptions.length === 0}
                    showClearOption={false}
                    description={
                        instructorOptions.length === 0
                            ? `Dodaj instruktora z kategorią ${selectedCategory}.`
                            : undefined
                    }
                />

                <SearchableSelectFormField
                    key={`vehicle-${selectedCategory}`}
                    control={form.control}
                    name="vehicleUuid"
                    label="Pojazd"
                    options={getLessonVehicleSelectOptions(vehicleOptions)}
                    placeholder={`Brak pojazdu dla kat. ${selectedCategory}`}
                    searchPlaceholder="Szukaj pojazdu"
                    emptyText="Nie znaleźliśmy takiego pojazdu."
                    disabled={vehicleOptions.length === 0}
                    showClearOption={false}
                    description={
                        vehicleOptions.length === 0
                            ? `Dodaj aktywny pojazd z kategorią ${selectedCategory}.`
                            : undefined
                    }
                />

                {vehicleComplianceWarning && (
                    <NoticeBox
                        variant="alert"
                        size="sm"
                        className="sm:col-span-2"
                        title={vehicleComplianceWarning.title}
                        description={vehicleComplianceWarning.description}
                    />
                )}

                <DatePickerFormField
                    control={form.control}
                    name="lessonDate"
                    label="Data"
                    placeholder="Wybierz datę jazdy"
                    required
                    // QA-WEB-010: the mirror of the ordinary dialog's
                    // `disablePastDates` - this window exists only for a day
                    // that already happened.
                    disableFutureDates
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
                    name="startTime"
                    label="Godzina rozpoczęcia"
                    inputComponent={TimeInput}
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
                placeholder="np. gdzie dokładnie kursant miał czekać"
                textareaClassName="min-h-20"
            />

            <TextareaFormField
                control={form.control}
                name="completionNote"
                label="Notatka po jeździe"
                placeholder="np. przebieg jazdy, uwagi instruktora"
                textareaClassName="min-h-20"
            />

            {children?.({ canSubmit })}
        </>
    );
};
