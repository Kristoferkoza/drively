'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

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

const selectClassName =
    'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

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

    const defaultEnrollmentUuid = exam?.enrollmentUuid ?? students[0]?.uuid ?? '';

    return (
        <form action={formAction} className="grid gap-2 xl:grid-cols-[minmax(12rem,1.5fr)_9rem_9rem_9rem_12rem_6rem_8rem_minmax(12rem,1fr)_auto]">
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            {exam ? <input type="hidden" name="examUuid" value={exam.uuid} /> : null}

            <select
                name="enrollmentUuid"
                defaultValue={defaultEnrollmentUuid}
                className={selectClassName}
                aria-label="Kursant"
                disabled={Boolean(exam)}
                required
            >
                {!exam && <option value="">Wybierz kursanta</option>}
                {exam ? (
                    <option value={exam.enrollmentUuid}>
                        {exam.studentName} · Kat. {exam.category}
                    </option>
                ) : (
                    students.map((student) => (
                        <option key={student.uuid} value={student.uuid}>
                            {student.fullName} · Kat. {student.category}
                        </option>
                    ))
                )}
            </select>

            <select
                name="examKind"
                defaultValue={exam?.examKind ?? 'INTERNAL'}
                className={selectClassName}
                aria-label="Rodzaj egzaminu"
            >
                {courseExamKindOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            <select
                name="examType"
                defaultValue={exam?.examType ?? 'THEORY'}
                className={selectClassName}
                aria-label="Typ egzaminu"
            >
                {courseExamTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            <select
                name="status"
                defaultValue={exam?.status ?? 'SCHEDULED'}
                className={selectClassName}
                aria-label="Status egzaminu"
            >
                {courseExamStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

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

            <select
                name="practicePassed"
                defaultValue={
                    exam?.practicePassed === true
                        ? 'true'
                        : exam?.practicePassed === false
                          ? 'false'
                          : ''
                }
                className={selectClassName}
                aria-label="Wynik praktyki"
            >
                <option value="">Praktyka</option>
                <option value="true">Zdana</option>
                <option value="false">Niezdana</option>
            </select>

            <Textarea
                name="resultNote"
                defaultValue={exam?.resultNote ?? ''}
                placeholder="Powód/notatka"
                aria-label="Notatka do egzaminu"
                className="min-h-10 resize-y xl:min-h-10"
            />

            <Button type="submit" size="sm" disabled={pending || (!exam && students.length === 0)}>
                {pending ? <Spinner /> : <Save className="size-4" aria-hidden="true" />}
                {exam ? 'Zapisz' : 'Dodaj'}
            </Button>

            {exam?.updatedAt ? (
                <p className="text-muted-foreground xl:col-span-9 text-xs">
                    Ostatnia aktualizacja: <DateTime date={exam.updatedAt} format="datetime" />
                </p>
            ) : null}
        </form>
    );
};
