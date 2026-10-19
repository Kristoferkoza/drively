import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { SearchableSelectFormField } from '@/components/form-fields';

import type { LicenseCategoryCode } from '@/lib/category';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';
import { LessonScheduleReadOnlyField } from './LessonScheduleReadOnlyField';
import { MissingInstructorHint } from './MissingInstructorHint';
import {
    getLessonInstructorSelectOptions,
    getLessonVehicleSelectOptions,
    getVehicleComplianceWarning,
} from './lesson-schedule-options';

type LessonScheduleForm = UseFormReturn<
    LessonScheduleFormInput,
    unknown,
    LessonScheduleFormData
>;
type LessonInstructorOption = LessonSchedulingOptions['instructors'][number];
type LessonVehicleOption = LessonSchedulingOptions['vehicles'][number];

interface LessonScheduleResourceFieldsProps {
    form: LessonScheduleForm;
    schoolSlug: string;
    selectedCategory: LicenseCategoryCode;
    instructorOptions: LessonInstructorOption[];
    vehicleOptions: LessonVehicleOption[];
    lesson?: DrivingLesson;
    lockInstructor?: boolean;
    lockedInstructor?: LessonInstructorOption;
}

export const LessonScheduleResourceFields = ({
    form,
    schoolSlug,
    selectedCategory,
    instructorOptions,
    vehicleOptions,
    lesson,
    lockInstructor = false,
    lockedInstructor,
}: LessonScheduleResourceFieldsProps) => {
    const hasMatchingInstructor = instructorOptions.length > 0;
    const hasMatchingVehicle = vehicleOptions.length > 0;
    const lockedInstructorSupportsCategory =
        lockedInstructor?.categories.includes(selectedCategory) ?? false;

    const selectedVehicleUuid = useWatch({
        control: form.control,
        name: 'vehicleUuid',
    });
    const selectedVehicle = vehicleOptions.find(
        (vehicle) => vehicle.uuid === selectedVehicleUuid,
    );
    // Named right where the pick happens, not only two clicks
    // away on the Serwis tab, and it stays visible while the rest of the
    // form (the date and time fields below) is filled in.
    const vehicleComplianceWarning =
        getVehicleComplianceWarning(selectedVehicle);

    return (
        <>
            {lesson ? (
                <>
                    <LessonScheduleReadOnlyField
                        label="Instruktor"
                        value={lesson.instructorName}
                    />
                </>
            ) : lockInstructor ? (
                <>
                    <LessonScheduleReadOnlyField
                        label="Instruktor"
                        value={
                            lockedInstructor?.name ??
                            `Brak instruktora dla kat. ${selectedCategory}`
                        }
                        description={
                            lockedInstructorSupportsCategory
                                ? `Instruktor wybrany w kalendarzu obsługuje kat. ${selectedCategory}.`
                                : `Nie obsługuje kat. ${selectedCategory}. Zmień kursanta albo filtr instruktora.`
                        }
                    />
                </>
            ) : (
                <SearchableSelectFormField
                    key={`instructor-${selectedCategory}`}
                    control={form.control}
                    name="instructorUuid"
                    label="Instruktor"
                    options={getLessonInstructorSelectOptions(
                        instructorOptions,
                    )}
                    placeholder={
                        hasMatchingInstructor
                            ? 'Wybierz instruktora'
                            : `Brak instruktora dla kat. ${selectedCategory}`
                    }
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    disabled={!hasMatchingInstructor}
                    showClearOption={false}
                    description={
                        !hasMatchingInstructor ? (
                            <MissingInstructorHint
                                schoolSlug={schoolSlug}
                                category={selectedCategory}
                            />
                        ) : undefined
                    }
                />
            )}

            <SearchableSelectFormField
                key={`vehicle-${selectedCategory}`}
                control={form.control}
                name="vehicleUuid"
                label="Pojazd"
                options={getLessonVehicleSelectOptions(vehicleOptions)}
                placeholder={
                    hasMatchingVehicle
                        ? 'Wybierz pojazd'
                        : `Brak pojazdu dla kat. ${selectedCategory}`
                }
                searchPlaceholder="Szukaj pojazdu"
                emptyText="Nie znaleźliśmy takiego pojazdu."
                disabled={!hasMatchingVehicle}
                showClearOption={false}
                description={
                    !hasMatchingVehicle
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
        </>
    );
};
