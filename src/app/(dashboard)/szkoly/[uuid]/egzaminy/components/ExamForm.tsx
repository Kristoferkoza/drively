'use client';

import { useEffect } from 'react';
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

interface ExamFormProps {
    schoolUuid: string;
    students: SchoolStudent[];
    exam?: CourseExam;
}

export const ExamForm = ({ schoolUuid, students, exam }: ExamFormProps) => {
    const router = useRouter();
    const action = exam ? updateSchoolCourseExam : createSchoolCourseExam;
    const defaultEnrollmentUuid =
        exam?.enrollmentUuid ?? students[0]?.uuid ?? '';
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: courseExamWriteSchema,
            defaultFormValues: {
                schoolUuid,
                examUuid: exam?.uuid,
                enrollmentUuid: defaultEnrollmentUuid,
                examKind: exam?.examKind ?? 'INTERNAL',
                examType: exam?.examType ?? 'THEORY',
                status: exam?.status ?? 'SCHEDULED',
                scheduledAt: formatDateTimeLocal(exam?.scheduledAt ?? null),
                theoryPoints: exam?.theoryPoints ?? '',
                practicePassed: formatPracticePassed(
                    exam?.practicePassed ?? null,
                ),
                resultNote: exam?.resultNote ?? '',
            },
        });

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="grid gap-2 xl:grid-cols-[minmax(12rem,1.5fr)_9rem_9rem_9rem_12rem_6rem_8rem_minmax(12rem,1fr)_auto]"
                noValidate
            >
                <input
                    type="hidden"
                    value={schoolUuid}
                    {...form.register('schoolUuid')}
                />
                {exam ? (
                    <input
                        type="hidden"
                        value={exam.uuid}
                        {...form.register('examUuid')}
                    />
                ) : null}

                <SingleSelectFormField
                    control={form.control}
                    name="enrollmentUuid"
                    label="Kursant"
                    showLabel={false}
                    options={
                        exam
                            ? [
                                  {
                                      value: exam.enrollmentUuid,
                                      label: `${exam.studentName} · Kat. ${exam.category}`,
                                  },
                              ]
                            : students.map((student) => ({
                                  value: student.uuid,
                                  label: `${student.fullName} · Kat. ${student.category}`,
                              }))
                    }
                    placeholder="Wybierz kursanta"
                    disabled={Boolean(exam)}
                    required
                    showClearOption={!exam}
                />

                <SingleSelectFormField
                    control={form.control}
                    name="examKind"
                    label="Rodzaj egzaminu"
                    showLabel={false}
                    options={courseExamKindOptions}
                    showClearOption={false}
                />

                <SingleSelectFormField
                    control={form.control}
                    name="examType"
                    label="Typ egzaminu"
                    showLabel={false}
                    options={courseExamTypeOptions}
                    showClearOption={false}
                />

                <SingleSelectFormField
                    control={form.control}
                    name="status"
                    label="Status egzaminu"
                    showLabel={false}
                    options={courseExamStatusOptions}
                    showClearOption={false}
                />

                <InputFormField
                    control={form.control}
                    name="scheduledAt"
                    label="Termin egzaminu"
                    showLabel={false}
                    type="datetime-local"
                    aria-label="Termin egzaminu"
                />

                <InputFormField
                    control={form.control}
                    name="theoryPoints"
                    label="Punkty z teorii"
                    showLabel={false}
                    type="number"
                    min={0}
                    max={74}
                    placeholder="Pkt"
                    aria-label="Punkty z teorii"
                />

                <SingleSelectFormField
                    control={form.control}
                    name="practicePassed"
                    label="Wynik praktyki"
                    showLabel={false}
                    options={[
                        { value: 'true', label: 'Zdana' },
                        { value: 'false', label: 'Niezdana' },
                    ]}
                    placeholder="Praktyka"
                    clearOptionText="Praktyka"
                />

                <TextareaFormField
                    control={form.control}
                    name="resultNote"
                    label="Notatka do egzaminu"
                    showLabel={false}
                    placeholder="Powód/notatka"
                    aria-label="Notatka do egzaminu"
                    textareaClassName="min-h-10 resize-y xl:min-h-10"
                />

                <Button
                    type="submit"
                    size="sm"
                    disabled={pending || (!exam && students.length === 0)}
                >
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Save className="size-4" aria-hidden="true" />
                    )}
                    {exam ? 'Zapisz' : 'Dodaj'}
                </Button>

                {exam?.updatedAt ? (
                    <p className="text-muted-foreground text-xs xl:col-span-9">
                        Ostatnia aktualizacja:{' '}
                        <DateTime date={exam.updatedAt} format="datetime" />
                    </p>
                ) : null}
            </form>
        </Form>
    );
};
