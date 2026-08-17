import type { UseFormReturn } from 'react-hook-form';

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
import {
    getLessonInstructorSelectOptions,
    getLessonVehicleSelectOptions,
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
    selectedCategory: LicenseCategoryCode;
    instructorOptions: LessonInstructorOption[];
    vehicleOptions: LessonVehicleOption[];
    lesson?: DrivingLesson;
    lockInstructor?: boolean;
    lockedInstructor?: LessonInstructorOption;
}

export const LessonScheduleResourceFields = ({
    form,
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

    return (
        <>
            {lesson ? (
                <>
                    <input type="hidden" {...form.register('instructorUuid')} />
                    <LessonScheduleReadOnlyField
                        label="Instruktor"
                        value={lesson.instructorName}
                    />
                </>
            ) : lockInstructor ? (
                <>
                    <input type="hidden" {...form.register('instructorUuid')} />
                    <LessonScheduleReadOnlyField
                        label="Instruktor"
                        value={
                            lockedInstructor?.name ??
                            `Brak instruktora dla kat. ${selectedCategory}`
                        }
                        description={
                            lockedInstructorSupportsCategory
                                ? 'Instruktor jest zgodny z aktualnym kontekstem kalendarza.'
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
                    placeholder={`Brak instruktora dla kat. ${selectedCategory}`}
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    disabled={!hasMatchingInstructor}
                    showClearOption={false}
                    description={
                        !hasMatchingInstructor
                            ? `Dodaj instruktora z kategorią ${selectedCategory}.`
                            : undefined
                    }
                />
            )}

            <SearchableSelectFormField
                key={`vehicle-${selectedCategory}`}
                control={form.control}
                name="vehicleUuid"
                label="Pojazd"
                options={getLessonVehicleSelectOptions(vehicleOptions)}
                placeholder={`Brak pojazdu dla kat. ${selectedCategory}`}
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
        </>
    );
};
