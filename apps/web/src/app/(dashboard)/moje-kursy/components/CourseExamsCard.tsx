'use client';

import { useRouter } from 'next/navigation';

import { CalendarCheck, Save } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { RecordRow } from '@/components/RecordRow';
import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { ExamStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { courseExamTypeOptions } from '@/lib/course-exams/constants';
import type { CourseExam } from '@/lib/course-exams/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
import { theoryExamFacts } from '@/lib/theory-exam-facts';
import type { FormState } from '@/types/form-state';

import { createMyCourseStateExamSchema } from '../lib/schemas';
import { StateTheoryResultForm } from './StateTheoryResultForm';

interface CourseExamsCardProps {
    exams: CourseExam[];
    createStateExamAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    recordTheoryResultAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    /** The backend takes a result only on a course still running. */
    isCourseActive: boolean;
}

export const CourseExamsCard = ({
    exams,
    createStateExamAction,
    recordTheoryResultAction,
    isCourseActive,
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

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset();
            router.refresh();
        },
    });

    return (
        <Card>
            <CardHeader>
                <IconText icon={CalendarCheck} iconTone="primary">
                    <CardTitle>Egzaminy</CardTitle>
                </IconText>
                <CardDescription>
                    Egzaminy wewnętrzne i terminy państwowe WORD.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {exams.length > 0 ? (
                    <div className="space-y-2">
                        {exams.map((exam) => (
                            <RecordRow key={exam.uuid}>
                                <div className="space-y-1 text-sm">
                                    <div className="font-bold">
                                        {getCourseExamKindLabel(exam.examKind)}{' '}
                                        ·{' '}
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
                                            ? ` · ${exam.theoryPoints}/${theoryExamFacts.maxScore} pkt`
                                            : ''}
                                    </div>
                                    {exam.resultNote && (
                                        <div className="text-muted-foreground text-xs">
                                            {exam.resultNote}
                                        </div>
                                    )}
                                    {/* Only the WORD theory result is the learner's to enter; the practical counts towards the school's pass rate. */}
                                    {isCourseActive &&
                                        exam.examKind === 'STATE' &&
                                        exam.examType === 'THEORY' &&
                                        exam.status !== 'CANCELLED' &&
                                        exam.canRecordResult && (
                                            <StateTheoryResultForm
                                                exam={exam}
                                                recordResultAction={
                                                    recordTheoryResultAction
                                                }
                                            />
                                        )}
                                    {exam.examKind === 'STATE' &&
                                        exam.examType === 'PRACTICAL' &&
                                        exam.status === 'SCHEDULED' && (
                                            <div className="text-muted-foreground text-xs">
                                                Wynik egzaminu praktycznego
                                                wpisuje szkoła, gdy dostanie go
                                                z WORD.
                                            </div>
                                        )}
                                </div>
                                <ExamStatusBadge status={exam.status} />
                            </RecordRow>
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        icon={CalendarCheck}
                        title="Brak egzaminów"
                        description="Nie masz jeszcze wpisanych egzaminów wewnętrznych ani terminów WORD."
                        variant="inline"
                    />
                )}

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="bg-muted/40 grid gap-3 rounded-md p-4"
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
                        <Button
                            type="submit"
                            size="sm"
                            icon={Save}
                            loading={pending}
                        >
                            Zapisz termin WORD
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
