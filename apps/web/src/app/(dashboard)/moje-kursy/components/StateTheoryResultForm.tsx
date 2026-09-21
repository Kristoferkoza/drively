'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { CourseExam } from '@/lib/course-exams/schemas';
import type { FormState } from '@/types/form-state';

const initialState: FormState = { success: false };

const RESULTS = [
    { value: 'PASSED', label: 'Zdany', change: 'Zmień na zdany' },
    { value: 'FAILED', label: 'Niezdany', change: 'Zmień na niezdany' },
] as const;

interface StateTheoryResultFormProps {
    exam: CourseExam;
    recordResultAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

// The learner's own WORD theory result. Once entered, the status badge shows it
// and only the other answer is offered, as a correction.
export const StateTheoryResultForm = ({
    exam,
    recordResultAction,
}: StateTheoryResultFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        recordResultAction,
        initialState,
    );

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <form
            action={formAction}
            className="flex flex-wrap items-center gap-2"
            aria-label="Wynik egzaminu teoretycznego WORD"
        >
            <input type="hidden" name="examUuid" value={exam.uuid} />
            <input
                type="hidden"
                name="expectedUpdatedAt"
                value={exam.updatedAt.toISOString()}
            />
            {exam.status === 'SCHEDULED' ? (
                <>
                    <span className="text-muted-foreground text-xs">
                        Wynik z WORD:
                    </span>
                    {RESULTS.map(({ value, label }) => (
                        <Button
                            key={value}
                            type="submit"
                            name="result"
                            value={value}
                            size="sm"
                            variant="outline"
                            disabled={pending}
                        >
                            {label}
                        </Button>
                    ))}
                </>
            ) : (
                RESULTS.filter(({ value }) => value !== exam.status).map(
                    ({ value, change }) => (
                        <Button
                            key={value}
                            type="submit"
                            name="result"
                            value={value}
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                        >
                            {change}
                        </Button>
                    ),
                )
            )}
        </form>
    );
};
