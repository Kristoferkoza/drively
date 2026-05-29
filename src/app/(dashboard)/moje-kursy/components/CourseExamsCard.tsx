'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarCheck, Save } from 'lucide-react';
import { toast } from 'sonner';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { courseExamTypeOptions } from '@/lib/course-exams/constants';
import {
    getCourseExamKindLabel,
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
import type { CourseExam } from '@/lib/course-exams/schemas';
import type { FormState } from '@/types/formState';

const INITIAL_STATE: FormState = { success: false };

const selectClassName =
    'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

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
    const [state, formAction, pending] = useActionState(
        createStateExamAction,
        INITIAL_STATE,
    );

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
                            className="flex flex-col gap-2 rounded-lg bg-muted p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="space-y-1 text-sm">
                                <div className="font-bold">
                                    {getCourseExamKindLabel(exam.examKind)} ·{' '}
                                    {getCourseExamTypeLabel(exam.examType)}
                                </div>
                                <div className="text-muted-foreground text-xs">
                                    {exam.scheduledAt ? (
                                        <DateTime date={exam.scheduledAt} format="datetime" />
                                    ) : (
                                        'Bez terminu'
                                    )}
                                    {exam.theoryPoints !== null
                                        ? ` · ${exam.theoryPoints}/74 pkt`
                                        : ''}
                                </div>
                                {exam.resultNote ? (
                                    <div className="text-muted-foreground text-xs">
                                        {exam.resultNote}
                                    </div>
                                ) : null}
                            </div>
                            <Badge
                                variant={getCourseExamStatusVariant(exam.status)}
                                showIcon={false}
                            >
                                {getCourseExamStatusLabel(exam.status)}
                            </Badge>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-sm">
                    Nie masz jeszcze wpisanych egzaminów wewnętrznych ani terminów WORD.
                </p>
            )}

            <form action={formAction} className="grid gap-2 rounded-lg border p-3">
                <div className="text-sm font-bold">Dodaj termin egzaminu WORD</div>
                <div className="grid gap-2 md:grid-cols-[10rem_1fr]">
                    <select
                        name="examType"
                        defaultValue="THEORY"
                        className={selectClassName}
                        aria-label="Typ egzaminu WORD"
                    >
                        {courseExamTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <Input
                        name="scheduledAt"
                        type="datetime-local"
                        aria-label="Termin egzaminu WORD"
                    />
                </div>
                <Textarea
                    name="resultNote"
                    placeholder="Opcjonalna notatka, np. WORD Kraków"
                    aria-label="Notatka do egzaminu WORD"
                />
                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? <Spinner /> : <Save className="size-4 shrink-0" aria-hidden="true" />}
                    Zapisz termin WORD
                </Button>
            </form>
        </div>
    );
};
