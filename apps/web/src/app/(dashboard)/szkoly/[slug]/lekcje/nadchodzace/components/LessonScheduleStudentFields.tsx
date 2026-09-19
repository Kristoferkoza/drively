import type { UseFormReturn } from 'react-hook-form';

import { SearchableSelectFormField } from '@/components/form-fields';

import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';
import { LessonScheduleReadOnlyField } from './LessonScheduleReadOnlyField';
import { getLessonSourceSelectOptions } from './lesson-schedule-options';

type LessonScheduleForm = UseFormReturn<
    LessonScheduleFormInput,
    unknown,
    LessonScheduleFormData
>;

interface LessonScheduleStudentFieldsProps {
    form: LessonScheduleForm;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
}

const getReadOnlyLessonSourceDescription = (lesson: DrivingLesson) => {
    if (lesson.sourceType === 'driving_hour_balance') {
        return `Saldo godzin · kat. ${lesson.category}`;
    }

    return `Kurs · kat. ${lesson.category}`;
};

export const LessonScheduleStudentFields = ({
    form,
    options,
    lesson,
}: LessonScheduleStudentFieldsProps) => (
    <>
        <input type="hidden" {...form.register('schoolSlug')} />
        {lesson && <input type="hidden" {...form.register('lessonUuid')} />}
        <input type="hidden" {...form.register('category')} />

        {lesson ? (
            <>
                <input type="hidden" {...form.register('lessonSourceKey')} />
                <LessonScheduleReadOnlyField
                    label="Kursant"
                    value={lesson.studentName}
                    description={getReadOnlyLessonSourceDescription(lesson)}
                />
            </>
        ) : (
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
        )}
    </>
);
