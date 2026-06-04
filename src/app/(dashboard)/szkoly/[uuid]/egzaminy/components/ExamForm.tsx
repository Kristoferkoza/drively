'use client';

import { useEffect, useMemo } from 'react';

import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    courseExamWriteSchema,
    type CourseExam,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { createSchoolCourseExam, updateSchoolCourseExam } from '../lib/actions';
import { ExamFields } from './ExamFields';
import { getExamDefaultFormValues } from './exam-form-defaults';

interface ExamFormProps {
    schoolUuid: string;
    students: SchoolStudent[];
    exam?: CourseExam;
    onSuccess?: () => void;
}

export const ExamForm = ({
    schoolUuid,
    students,
    exam,
    onSuccess,
}: ExamFormProps) => {
    const defaultFormValues = useMemo(
        () => getExamDefaultFormValues(schoolUuid, students, exam),
        [exam, schoolUuid, students],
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
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
            >
                <input type="hidden" {...form.register('schoolUuid')} />
                <input type="hidden" {...form.register('examKind')} />
                {exam && <input type="hidden" {...form.register('examUuid')} />}

                <ExamFields
                    form={form}
                    students={students}
                    exam={exam}
                    isTheoryExam={isTheoryExam}
                    isPracticalExam={isPracticalExam}
                />

                <DialogFooter>
                    <Button
                        type="submit"
                        disabled={pending || (!exam && students.length === 0)}
                    >
                        {pending ? (
                            <Spinner />
                        ) : (
                            <Save
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {exam ? 'Zapisz zmiany' : 'Dodaj egzamin'}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};
