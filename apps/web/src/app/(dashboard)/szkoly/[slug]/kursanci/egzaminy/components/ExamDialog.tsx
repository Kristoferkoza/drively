'use client';

import { useEffect, useMemo, useState } from 'react';

import { Save } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity/EntityFormDialog';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';

import { useDialogForm } from '@/hooks/use-dialog-form';
import {
    courseExamWriteSchema,
    type CourseExam,
    type CourseExamExaminerOption,
    type CourseExamStudentOption,
} from '@/lib/course-exams/schemas';

import { createSchoolCourseExam, updateSchoolCourseExam } from '../lib/actions';
import { ExamFields } from './ExamFields';
import { getExamDefaultFormValues } from './exam-form-defaults';

interface ExamDialogProps {
    schoolSlug: string;
    students: CourseExamStudentOption[];
    examinerOptions: CourseExamExaminerOption[];
    exam?: CourseExam;
}

export const ExamDialog = ({
    schoolSlug,
    students,
    examinerOptions,
    exam,
}: ExamDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => getExamDefaultFormValues(schoolSlug, exam),
        [exam, schoolSlug],
    );
    const formState = useDialogForm({
        action: exam ? updateSchoolCourseExam : createSchoolCourseExam,
        schema: courseExamWriteSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form, pending } = formState;
    const examType = form.watch('examType');
    const isTheoryExam = examType === 'THEORY';
    const isPracticalExam = examType === 'PRACTICAL';

    useEffect(() => {
        if (isTheoryExam) {
            form.setValue('practicePassed', '', { shouldValidate: false });
            return;
        }

        form.setValue('theoryPoints', '', { shouldValidate: false });
    }, [form, isTheoryExam]);

    return (
        <EntityFormDialog
            isEditing={Boolean(exam)}
            createTriggerLabel="Dodaj egzamin"
            title={
                exam ? 'Edytuj egzamin wewnętrzny' : 'Dodaj egzamin wewnętrzny'
            }
            description={
                exam
                    ? 'Zaktualizuj kursanta, termin, status, wynik, egzaminatora i zakres arkusza egzaminu wewnętrznego.'
                    : 'Dodaj egzamin wewnętrzny dla wybranego kursanta. Terminy egzaminów w WORD wpisuje kursant, szkoła ich nie zmienia.'
            }
            formState={formState}
        >
            <ExamFields
                form={form}
                students={students}
                examinerOptions={examinerOptions}
                exam={exam}
                isTheoryExam={isTheoryExam}
                isPracticalExam={isPracticalExam}
            />

            <DialogFooter sticky>
                <Button
                    type="submit"
                    icon={Save}
                    loading={pending}
                    disabled={!exam && students.length === 0}
                >
                    {exam ? 'Zapisz zmiany' : 'Dodaj egzamin'}
                </Button>
            </DialogFooter>
        </EntityFormDialog>
    );
};
