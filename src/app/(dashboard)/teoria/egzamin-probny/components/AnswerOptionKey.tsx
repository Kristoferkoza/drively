import { Check, X } from 'lucide-react';

import type { MockExamAnswerKey } from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

interface AnswerOptionKeyProps {
    answerKey: MockExamAnswerKey;
    selected?: boolean;
    className?: string;
}

export const AnswerOptionKey = ({
    answerKey,
    selected = false,
    className,
}: AnswerOptionKeyProps) => (
    <span
        className={cn(
            'border-border bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md border text-sm font-bold transition-colors',
            selected && 'border-primary bg-primary text-primary-foreground',
            className,
        )}
        aria-hidden="true"
    >
        {answerKey === 'TAK' ? (
            <Check className="size-5 shrink-0" />
        ) : answerKey === 'NIE' ? (
            <X className="size-5 shrink-0" />
        ) : (
            answerKey
        )}
    </span>
);
