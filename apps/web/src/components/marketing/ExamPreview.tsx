import { Check, Clock } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface ExamPreviewAnswer {
    text: string;
    /** The one answer shown as chosen/correct. */
    correct?: boolean;
}

interface ExamPreviewFact {
    label: string;
    value: string;
}

interface ExamPreviewProps {
    /** Line under the badge, e.g. "Pytanie 7 z 32 · Znaki nakazu". */
    meta: string;
    /** Progress through the mock exam, 0..1, drives the top bar. */
    progress: number;
    /** Countdown shown in the timer pill, e.g. "24:12". */
    timer: string;
    question: string;
    answers: ExamPreviewAnswer[];
    /** Footer stat row (time / question count / pass threshold). */
    facts: ExamPreviewFact[];
    className?: string;
}

/**
 * The decorative "sample exam screen" illustration shared by the landing hero
 * and the theory-exam hero. One component, one visual language, driven entirely
 * by data, so the two pages can no longer drift apart. Purely presentational and
 * inert (aria-hidden groups), it never claims to be a real, operable exam.
 */
export const ExamPreview = ({
    meta,
    progress,
    timer,
    question,
    answers,
    facts,
    className,
}: ExamPreviewProps) => (
    <Card
        className={cn(
            'relative w-full max-w-md overflow-hidden border-blue-600/15',
            className,
        )}
    >
        <div
            className="absolute inset-x-0 top-0 h-1 bg-blue-600"
            aria-hidden="true"
        />
        <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                    <Badge variant="pending" showIcon={false}>
                        Przykładowy ekran egzaminu
                    </Badge>
                    <p className="text-muted-foreground text-sm text-pretty">
                        {meta}
                    </p>
                </div>
                <div className="bg-muted flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5">
                    <Clock
                        className="text-muted-foreground size-3.5"
                        aria-hidden="true"
                    />
                    <span className="text-foreground text-sm font-bold tabular-nums">
                        {timer}
                    </span>
                </div>
            </div>

            <div
                className="bg-muted h-1.5 overflow-hidden rounded-full"
                aria-hidden="true"
            >
                <div
                    className="h-full rounded-full bg-blue-600"
                    style={{
                        width: `${Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%`,
                    }}
                />
            </div>

            <div className="bg-sky rounded-md border p-4">
                <p className="text-sm font-bold">Pytanie przykładowe</p>
                <p className="mt-2 text-sm text-pretty">{question}</p>
            </div>

            <div
                className="space-y-2.5"
                role="list"
                aria-label="Przykładowe odpowiedzi"
            >
                {answers.map((answer, index) => (
                    <div
                        key={answer.text}
                        role="listitem"
                        className={cn(
                            'flex items-center gap-3 rounded-md border px-3 py-2.5',
                            answer.correct
                                ? 'border-blue-600 bg-blue-600/5'
                                : 'border-border bg-muted/40',
                        )}
                    >
                        <span
                            className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                                answer.correct
                                    ? 'bg-blue-600 text-white'
                                    : 'border-border bg-surface text-foreground border',
                            )}
                            aria-hidden="true"
                        >
                            {answer.correct ? (
                                <Check className="size-3.5" strokeWidth={3} />
                            ) : (
                                String.fromCharCode(65 + index)
                            )}
                        </span>
                        <span
                            className={cn(
                                'text-sm',
                                answer.correct && 'text-info-text font-bold',
                            )}
                        >
                            {answer.text}
                        </span>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-3 gap-3 border-t pt-5">
                {facts.map((fact) => (
                    <div key={fact.label} className="min-w-0">
                        <p className="font-heading text-lg font-bold tabular-nums">
                            {fact.value}
                        </p>
                        <p className="text-muted-foreground text-xs text-pretty">
                            {fact.label}
                        </p>
                    </div>
                ))}
            </div>
        </CardContent>
    </Card>
);
