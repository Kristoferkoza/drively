'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { SingleSelect } from '@/components/select';
import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import {
    courseExamKindOptions,
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';
import type { CourseExam } from '@/lib/course-exams/schemas';
import type { FormState } from '@/types/formState';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { createSchoolCourseExam, updateSchoolCourseExam } from '../lib/actions';

const INITIAL_STATE: FormState = { success: false };

const formatDateTimeLocal = (date: Date | null): string => {
    if (!date) return '';
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

interface ExamFormProps {
    schoolUuid: string;
    students: SchoolStudent[];
    exam?: CourseExam;
}

export const ExamForm = ({ schoolUuid, students, exam }: ExamFormProps) => {
    const router = useRouter();
    const action = exam ? updateSchoolCourseExam : createSchoolCourseExam;
    const [state, formAction, pending] = useActionState(action, INITIAL_STATE);

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    const defaultEnrollmentUuid =
        exam?.enrollmentUuid ?? students[0]?.uuid ?? '';

    return (
        <form
            action={formAction}
            className="grid gap-2 xl:grid-cols-[minmax(12rem,1.5fr)_9rem_9rem_9rem_12rem_6rem_8rem_minmax(12rem,1fr)_auto]"
        >
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            {exam ? (
                <input type="hidden" name="examUuid" value={exam.uuid} />
            ) : null}

            <SingleSelect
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
                defaultValue={defaultEnrollmentUuid}
                placeholder="Wybierz kursanta"
                disabled={Boolean(exam)}
                required
                showClearOption={!exam}
            />

            <SingleSelect
                name="examKind"
                label="Rodzaj egzaminu"
                showLabel={false}
                options={courseExamKindOptions}
                defaultValue={exam?.examKind ?? 'INTERNAL'}
                showClearOption={false}
            />

            <SingleSelect
                name="examType"
                label="Typ egzaminu"
                showLabel={false}
                options={courseExamTypeOptions}
                defaultValue={exam?.examType ?? 'THEORY'}
                showClearOption={false}
            />

            <SingleSelect
                name="status"
                label="Status egzaminu"
                showLabel={false}
                options={courseExamStatusOptions}
                defaultValue={exam?.status ?? 'SCHEDULED'}
                showClearOption={false}
            />

            <Input
                name="scheduledAt"
                type="datetime-local"
                defaultValue={formatDateTimeLocal(exam?.scheduledAt ?? null)}
                aria-label="Termin egzaminu"
            />

            <Input
                name="theoryPoints"
                type="number"
                min={0}
                max={74}
                defaultValue={exam?.theoryPoints ?? ''}
                placeholder="Pkt"
                aria-label="Punkty z teorii"
            />

            <SingleSelect
                name="practicePassed"
                label="Wynik praktyki"
                showLabel={false}
                options={[
                    { value: 'true', label: 'Zdana' },
                    { value: 'false', label: 'Niezdana' },
                ]}
                defaultValue={
                    exam?.practicePassed === true
                        ? 'true'
                        : exam?.practicePassed === false
                          ? 'false'
                          : ''
                }
                placeholder="Praktyka"
                clearOptionText="Praktyka"
            />

            <Textarea
                name="resultNote"
                defaultValue={exam?.resultNote ?? ''}
                placeholder="Powód/notatka"
                aria-label="Notatka do egzaminu"
                className="min-h-10 resize-y xl:min-h-10"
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
    );
};
