'use client';

import { useEffect, useMemo } from 'react';

import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import {
    courseExamWriteSchema,
    type CourseExam,
    type CourseExamExaminerOption,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';
import { createSchoolCourseExam, updateSchoolCourseExam } from '../lib/actions';
import { ExamFields } from './ExamFields';
import { getExamDefaultFormValues } from './exam-form-defaults';

interface ExamFormProps {
    schoolSlug: string;
    students: SchoolStudent[];
    examinerOptions: CourseExamExaminerOption[];
    exam?: CourseExam;
    onSuccess?: () => void;
}

export const ExamForm = ({
    schoolSlug,
    students,
    examinerOptions,
    exam,
    onSuccess,
}: ExamFormProps) => {
    const defaultFormValues = useMemo(
        () => getExamDefaultFormValues(schoolSlug, students, exam),
        [exam, schoolSlug, students],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: exam ? updateSchoolCourseExam : createSchoolCourseExam,
            schema: courseExamWriteSchema,
            defaultFormValues,
        });
    const examType = form.watch('examType');
    const isTheoryExam = examType === 'THEORY';
    const isPracticalExam = examType === 'PRACTICAL';

    useDialogFormReset({ form, values: defaultFormValues });

    useEffect(() => {
        if (isTheoryExam) {
            form.setValue('practicePassed', '', { shouldValidate: false });
            return;
        }

        form.setValue('theoryPoints', '', { shouldValidate: false });
    }, [form, isTheoryExam]);

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ onSuccess });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
            >
                <input type="hidden" {...form.register('schoolSlug')} />
                <input type="hidden" {...form.register('examKind')} />
                {exam && <input type="hidden" {...form.register('examUuid')} />}
                {exam && (
                    <input
                        type="hidden"
                        {...form.register('expectedUpdatedAt')}
                    />
                )}

                <ExamFields
                    form={form}
                    students={students}
                    examinerOptions={examinerOptions}
                    exam={exam}
                    isTheoryExam={isTheoryExam}
                    isPracticalExam={isPracticalExam}
                />

                <DialogFooter>
                    <Button
                        type="submit"
                        icon={Save}
                        loading={pending}
                        disabled={!exam && students.length === 0}
                    >
                        {exam ? 'Zapisz zmiany' : 'Dodaj egzamin'}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};
