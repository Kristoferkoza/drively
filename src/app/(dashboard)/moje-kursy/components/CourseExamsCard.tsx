'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarCheck, Save } from 'lucide-react';
import { toast } from 'sonner';

import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { courseExamTypeOptions } from '@/lib/course-exams/constants';
import type { CourseExam } from '@/lib/course-exams/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
import type { FormState } from '@/types/formState';

import { createMyCourseStateExamSchema } from '../lib/schemas';

interface CourseExamsCardProps {
    exams: CourseExam[];
    createStateExamAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseExamsCard = ({
    exams,
    createStateExamAction,
}: CourseExamsCardProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createStateExamAction,
            schema: createMyCourseStateExamSchema,
            defaultFormValues: {
                examType: 'THEORY',
                scheduledDate: '',
                scheduledTime: '',
                resultNote: '',
            },
        });

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            form.reset();
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [form, router, state.message, state.success]);

    return (
        <div className="space-y-3 rounded-xl border p-4">
            <div className="flex items-center gap-2">
                <CalendarCheck className="size-4" aria-hidden="true" />
                <h2 className="text-sm font-bold">Egzaminy</h2>
            </div>

            {exams.length > 0 ? (
                <div className="space-y-2">
                    {exams.map((exam) => (
                        <div
                            key={exam.uuid}
                            className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="space-y-1 text-sm">
                                <div className="font-bold">
                                    {getCourseExamKindLabel(exam.examKind)} ·{' '}
                                    {getCourseExamTypeLabel(exam.examType)}
                                </div>
                                <div className="text-muted-foreground text-xs">
                                    {exam.scheduledAt ? (
                                        <DateTime
                                            date={exam.scheduledAt}
                                            format="datetime"
                                        />
                                    ) : (
                                        'Bez terminu'
                                    )}
                                    {exam.theoryPoints !== null
                                        ? ` · ${exam.theoryPoints}/74 pkt`
                                        : ''}
                                </div>
                                {exam.resultNote && (
                                    <div className="text-muted-foreground text-xs">
                                        {exam.resultNote}
                                    </div>
                                )}
                            </div>
                            <Badge
                                variant={getCourseExamStatusVariant(
                                    exam.status,
                                )}
                                showIcon={false}
                            >
                                {getCourseExamStatusLabel(exam.status)}
                            </Badge>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-sm">
                    Nie masz jeszcze wpisanych egzaminów wewnętrznych ani
                    terminów WORD.
                </p>
            )}

            <Form {...form}>
                <form
                    ref={formRef}
                    onSubmit={handleSubmit}
                    className="grid gap-3 rounded-lg border p-3"
                    noValidate
                >
                    <div className="text-sm font-bold">
                        Dodaj termin egzaminu WORD
                    </div>
                    <div className="grid gap-2 md:grid-cols-[10rem_1fr_9rem]">
                        <SingleSelectFormField
                            control={form.control}
                            name="examType"
                            label="Typ egzaminu WORD"
                            showLabel={false}
                            options={courseExamTypeOptions}
                            showClearOption={false}
                        />
                        <DatePickerFormField
                            control={form.control}
                            name="scheduledDate"
                            label="Data egzaminu WORD"
                            showLabel={false}
                            placeholder="Data egzaminu"
                        />
                        <InputFormField
                            control={form.control}
                            name="scheduledTime"
                            label="Godzina egzaminu WORD"
                            showLabel={false}
                            inputComponent={TimeInput}
                            aria-label="Godzina egzaminu WORD"
                        />
                    </div>
                    <TextareaFormField
                        control={form.control}
                        name="resultNote"
                        label="Notatka do egzaminu WORD"
                        showLabel={false}
                        placeholder="Opcjonalna notatka, np. WORD Kraków"
                    />
                    <Button type="submit" size="sm" disabled={pending}>
                        {pending ? (
                            <Spinner />
                        ) : (
                            <Save
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        Zapisz termin WORD
                    </Button>
                </form>
            </Form>
        </div>
    );
};
