import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

interface ExamQuestionActionsProps {
    canAnswer: boolean;
    submitting: boolean;
    selectedAnswer: TheoryAnswerKey | null;
    submitButtonLabel: string;
    className?: string;
    onClearAnswer: () => void;
    onSubmit: () => void;
    size?: 'default' | 'sm';
}

export const ExamQuestionActions = ({
    canAnswer,
    submitting,
    selectedAnswer,
    submitButtonLabel,
    className,
    onClearAnswer,
    onSubmit,
    size = 'default',
}: ExamQuestionActionsProps) => (
    <div
        className={cn(
            'grid grid-cols-2 gap-3 sm:flex sm:justify-end',
            className,
        )}
    >
        <Button
            type="button"
            size={size}
            variant="outline"
            onClick={onClearAnswer}
            disabled={!canAnswer || submitting || !selectedAnswer}
            className="w-full sm:w-auto"
        >
            Wyczyść wybór
        </Button>

        <Button
            type="button"
            size={size}
            onClick={onSubmit}
            disabled={!canAnswer || submitting || !selectedAnswer}
            className="w-full sm:w-auto"
        >
            {submitButtonLabel}
        </Button>
    </div>
);
