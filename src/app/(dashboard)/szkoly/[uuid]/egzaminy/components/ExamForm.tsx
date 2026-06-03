'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import {
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import {
    courseExamKindOptions,
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';
import {
    courseExamWriteSchema,
    type CourseExam,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { createSchoolCourseExam, updateSchoolCourseExam } from '../lib/actions';

const formatDateTimeLocal = (date: Date | null): string => {
    if (!date) return '';
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const formatPracticePassed = (practicePassed: boolean | null): string => {
    if (practicePassed === true) return 'true';
    if (practicePassed === false) return 'false';
    return '';
};

const getDefaultFormValues = (
    schoolUuid: string,
    students: SchoolStudent[],
    exam?: CourseExam,
) => ({
    schoolUuid,
    examUuid: exam?.uuid,
    enrollmentUuid: exam?.enrollmentUuid ?? students[0]?.uuid ?? '',
    examKind: exam?.examKind ?? 'INTERNAL',
    examType: exam?.examType ?? 'THEORY',
    status: exam?.status ?? 'SCHEDULED',
    scheduledAt: formatDateTimeLocal(exam?.scheduledAt ?? null),
    theoryPoints: exam?.theoryPoints ?? '',
    practicePassed: formatPracticePassed(exam?.practicePassed ?? null),
    resultNote: exam?.resultNote ?? '',
});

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
    const router = useRouter();
    const defaultFormValues = useMemo(
        () => getDefaultFormValues(schoolUuid, students, exam),
        [exam, schoolUuid, students],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: exam ? updateSchoolCourseExam : createSchoolCourseExam,
            schema: courseExamWriteSchema,
            defaultFormValues,
        });

    useEffect(() => {
        form.reset(defaultFormValues);
    }, [defaultFormValues, form]);

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            onSuccess?.();
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [onSuccess, router, state.message, state.success]);

    const studentOptions = exam
        ? [
              {
                  value: exam.enrollmentUuid,
                  label: `${exam.studentName} · Kat. ${exam.category}`,
              },
          ]
        : students.map((student) => ({
              value: student.uuid,
              label: `${student.fullName} · Kat. ${student.category}`,
          }));

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
            >
                <input type="hidden" {...form.register('schoolUuid')} />
                {exam ? (
                    <input type="hidden" {...form.register('examUuid')} />
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                    <SingleSelectFormField
                        control={form.control}
                        name="enrollmentUuid"
                        label="Kursant"
                        options={studentOptions}
                        placeholder="Wybierz kursanta"
                        disabled={Boolean(exam)}
                        required
                        showClearOption={!exam}
                    />

                    <InputFormField
                        control={form.control}
                        name="scheduledAt"
                        label="Termin egzaminu"
                        type="datetime-local"
                    />

                    <SingleSelectFormField
                        control={form.control}
                        name="examKind"
                        label="Rodzaj egzaminu"
                        options={courseExamKindOptions}
                        showClearOption={false}
                    />

                    <SingleSelectFormField
                        control={form.control}
                        name="examType"
                        label="Typ egzaminu"
                        options={courseExamTypeOptions}
                        showClearOption={false}
                    />

                    <SingleSelectFormField
                        control={form.control}
                        name="status"
                        label="Status egzaminu"
                        options={courseExamStatusOptions}
                        showClearOption={false}
                    />

                    <InputFormField
                        control={form.control}
                        name="theoryPoints"
                        label="Punkty z teorii"
                        type="number"
                        min={0}
                        max={74}
                        placeholder="np. 72"
                    />

                    <SingleSelectFormField
                        control={form.control}
                        name="practicePassed"
                        label="Wynik praktyki"
                        options={[
                            { value: 'true', label: 'Zdana' },
                            { value: 'false', label: 'Niezdana' },
                        ]}
                        placeholder="Nie uzupełniono"
                        clearOptionText="Nie uzupełniono"
                    />
                </div>

                <TextareaFormField
                    control={form.control}
                    name="resultNote"
                    label="Notatka do egzaminu"
                    placeholder="Dodaj informację o wyniku, terminie albo przyczynie odwołania."
                    textareaClassName="min-h-28 resize-y"
                />

                {exam?.updatedAt ? (
                    <p className="text-muted-foreground text-xs">
                        Ostatnia aktualizacja:{' '}
                        <DateTime date={exam.updatedAt} format="datetime" />
                    </p>
                ) : null}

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
