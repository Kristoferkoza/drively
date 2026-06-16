import type { UseFormReturn } from 'react-hook-form';

import { SingleSelectFormField } from '@/components/form-fields';

import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';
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

export const LessonScheduleStudentFields = ({
    form,
    options,
    lesson,
}: LessonScheduleStudentFieldsProps) => (
    <>
        <input type="hidden" {...form.register('schoolUuid')} />
        {lesson && <input type="hidden" {...form.register('lessonUuid')} />}
        <input type="hidden" {...form.register('category')} />

        <SingleSelectFormField
            control={form.control}
            name="lessonSourceKey"
            label="Kursant lub saldo godzin"
            description="Wybierz aktywny kurs albo kupione saldo jazd doszkalających."
            className="sm:col-span-2"
            options={getLessonSourceSelectOptions(options, lesson)}
            showClearOption={false}
        />
    </>
);
