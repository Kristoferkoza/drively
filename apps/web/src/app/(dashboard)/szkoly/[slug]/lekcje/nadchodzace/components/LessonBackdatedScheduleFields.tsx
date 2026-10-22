'use client';

import { useMemo } from 'react';

import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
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

import {
    LESSON_DURATION_MINUTES,
    type BackdatedLessonScheduleFormData,
    type BackdatedLessonScheduleFormInput,
} from '../../lib/schemas';
import { MissingInstructorHint } from './MissingInstructorHint';
import { getLessonSourceCategory } from './lesson-schedule-defaults';
import {
    getLessonInstructorSelectOptions,
    getLessonSourceSelectOptions,
    getLessonVehicleSelectOptions,
    getMatchingLessonInstructors,
    getMatchingLessonVehicles,
    getVehicleComplianceWarning,
} from './lesson-schedule-options';
import { useLessonResourceDefaults } from './use-lesson-resource-defaults';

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
    schoolSlug: string;
    options: LessonSchedulingOptions;
    children?: (state: LessonBackdatedScheduleFieldsState) => React.ReactNode;
}

// A deliberately smaller sibling of `LessonScheduleFields`, not a variant: it
// never edits, never proposes and never shows free-slot availability, because a
// free hour is a planning concept. It adds a completion note instead.
export const LessonBackdatedScheduleFields = ({
    form,
    schoolSlug,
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
    // Empty fields still submit, so the office reads which one is missing.
    const canSubmit =
        options.students.length + options.drivingHourBalances.length > 0 &&
        instructorOptions.length > 0 &&
        vehicleOptions.length > 0;

    useLessonResourceDefaults({
        form,
        category: selectedCategory,
        instructorOptions,
        vehicleOptions,
    });

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <SearchableSelectFormField
                    control={form.control}
                    name="lessonSourceKey"
                    label="Kursant lub saldo godzin"
                    description="Wybierz aktywny kurs albo kupione saldo jazd doszkalających."
                    options={getLessonSourceSelectOptions(options)}
                    searchPlaceholder="Szukaj po nazwisku lub adresie"
                    emptyText="Nie znaleźliśmy takiego kursanta."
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
                    placeholder={
                        instructorOptions.length > 0
                            ? 'Wybierz instruktora'
                            : `Brak instruktora dla kat. ${selectedCategory}`
                    }
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    disabled={instructorOptions.length === 0}
                    showClearOption={false}
                    description={
                        instructorOptions.length === 0 ? (
                            <MissingInstructorHint
                                schoolSlug={schoolSlug}
                                category={selectedCategory}
                            />
                        ) : undefined
                    }
                />

                <SearchableSelectFormField
                    key={`vehicle-${selectedCategory}`}
                    control={form.control}
                    name="vehicleUuid"
                    label="Pojazd"
                    options={getLessonVehicleSelectOptions(vehicleOptions)}
                    placeholder={
                        vehicleOptions.length > 0
                            ? 'Wybierz pojazd'
                            : `Brak pojazdu dla kat. ${selectedCategory}`
                    }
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
                    <ErrorBox className="sm:col-span-2">
                        <span className="font-bold">
                            {vehicleComplianceWarning.title}
                        </span>{' '}
                        {vehicleComplianceWarning.description}
                    </ErrorBox>
                )}

                <DatePickerFormField
                    control={form.control}
                    name="lessonDate"
                    label="Data"
                    placeholder="Wybierz datę jazdy"
                    required
                    // The mirror of the ordinary dialog's
                    // `disablePastDates` - this window exists only for a day
                    // that already happened.
                    disableFutureDates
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
