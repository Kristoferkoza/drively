import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';

import { NoticeBox } from '@/components/NoticeBox';
import {
    DatePickerFormField,
    InputFormField,
    SearchableSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { DateTime } from '@/components/time/DateTime';

import {
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';
import type {
    CourseExam,
    CourseExamExaminerOption,
    courseExamWriteSchema,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';
import {
    getExamExaminerOptions,
    getExamStudentOptions,
} from './exam-form-defaults';

type CourseExamFormInput = z.input<typeof courseExamWriteSchema>;
type CourseExamFormOutput = z.output<typeof courseExamWriteSchema>;
type CourseExamForm = UseFormReturn<
    CourseExamFormInput,
    unknown,
    CourseExamFormOutput
>;

interface ExamFieldsProps {
    form: CourseExamForm;
    students: SchoolStudent[];
    examinerOptions: CourseExamExaminerOption[];
    exam?: CourseExam;
    isTheoryExam: boolean;
    isPracticalExam: boolean;
}

export const ExamFields = ({
    form,
    students,
    examinerOptions,
    exam,
    isTheoryExam,
    isPracticalExam,
}: ExamFieldsProps) => {
    const studentOptions = getExamStudentOptions(students, exam);
    const examinerSelectOptions = getExamExaminerOptions(examinerOptions, exam);

    return (
        <>
            <NoticeBox
                size="sm"
                title="Tylko egzamin wewnętrzny"
                description="Panel szkoły służy do planowania i rozliczania egzaminów wewnętrznych. Terminy WORD pozostają danymi odczytywanymi z kont kursantów, a docelowo z integracji z systemem państwowym."
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <SearchableSelectFormField
                    control={form.control}
                    name="enrollmentUuid"
                    label="Kursant"
                    description={
                        exam
                            ? 'Wybór innego kursanta przenosi ten egzamin na jego konto. Oboje kursanci dostaną powiadomienie o korekcie.'
                            : undefined
                    }
                    options={studentOptions}
                    placeholder="Wybierz kursanta"
                    searchPlaceholder="Szukaj kursanta"
                    emptyText="Nie znaleźliśmy takiego kursanta."
                    showClearOption={!exam}
                />

                <SingleSelectFormField
                    control={form.control}
                    name="examType"
                    label="Typ egzaminu wewnętrznego"
                    options={courseExamTypeOptions}
                    showClearOption={false}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <DatePickerFormField
                    control={form.control}
                    name="scheduledDate"
                    label="Data egzaminu"
                />

                <InputFormField
                    control={form.control}
                    name="scheduledTime"
                    label="Godzina egzaminu"
                    inputComponent={TimeInput}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <SingleSelectFormField
                    control={form.control}
                    name="status"
                    label="Status egzaminu"
                    options={courseExamStatusOptions}
                    description={
                        isPracticalExam
                            ? 'Dla praktyki status „Zdany” albo „Niezdany” zapisuje wynik egzaminu.'
                            : undefined
                    }
                    showClearOption={false}
                />

                {isTheoryExam && (
                    <InputFormField
                        control={form.control}
                        name="theoryPoints"
                        label="Punkty z teorii"
                        type="number"
                        min={0}
                        max={74}
                        placeholder="np. 72"
                        description="Uzupełnij po egzaminie teoretycznym."
                    />
                )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <SearchableSelectFormField
                    control={form.control}
                    name="examinerUuid"
                    label="Egzaminator"
                    description="Trafia na arkusz przebiegu egzaminu wewnętrznego."
                    options={examinerSelectOptions}
                    placeholder="Wybierz egzaminatora"
                    searchPlaceholder="Szukaj egzaminatora"
                    emptyText="Nie znaleźliśmy takiego pracownika."
                    clearOptionText="Brak przypisanego egzaminatora"
                />
            </div>

            <TextareaFormField
                control={form.control}
                name="courseScope"
                label="Zakres egzaminu"
                placeholder="Np. plac manewrowy i jazda w ruchu miejskim."
                description="Trafia na arkusz przebiegu egzaminu wewnętrznego."
                textareaClassName="min-h-20 resize-y"
            />

            <TextareaFormField
                control={form.control}
                name="resultNote"
                label="Notatka do egzaminu"
                placeholder="Dodaj informację o wyniku, terminie albo przyczynie odwołania."
                textareaClassName="min-h-28 resize-y"
            />

            {exam?.updatedAt && (
                <p className="text-muted-foreground text-xs">
                    Ostatnia aktualizacja:{' '}
                    <DateTime date={exam.updatedAt} format="datetime" />
                </p>
            )}
        </>
    );
};
