import React from 'react';

import type {
    MockExamQuestionPhase,
    MockExamScope,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface ExamSessionHeaderProps {
    questionNumber: number;
    totalQuestions: number;
    scope: MockExamScope;
    points: number;
    phase: MockExamQuestionPhase;
    globalRemainingSeconds: number;
    questionRemainingSeconds: number;
    progress: number;
}

const formatClock = (seconds: number) => {
    const safeSeconds = Math.max(0, seconds);
    const minutes = Math.floor(safeSeconds / 60)
        .toString()
        .padStart(2, '0');
    const remainingSeconds = (safeSeconds % 60).toString().padStart(2, '0');

    return `${minutes}:${remainingSeconds}`;
};

export const ExamSessionHeader = ({
    questionNumber,
    totalQuestions,
    scope,
    points,
    phase,
    globalRemainingSeconds,
    questionRemainingSeconds,
    progress,
}: ExamSessionHeaderProps) => {
    return (
        <div className="bg-card border-border space-y-4 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-muted-foreground text-sm">
                        Pytanie {questionNumber} z {totalQuestions}
                    </p>
                    <p className="font-semibold">
                        {scope === 'basic'
                            ? 'Wiedza podstawowa'
                            : 'Wiedza specjalistyczna'}{' '}
                        · {points} pkt
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <div className="bg-muted rounded-lg px-3 py-2 text-sm">
                        <p className="text-muted-foreground">
                            Do końca egzaminu
                        </p>
                        <p className="font-mono font-bold">
                            {formatClock(globalRemainingSeconds)}
                        </p>
                    </div>

                    <div className="bg-muted rounded-lg px-3 py-2 text-sm">
                        <p className="text-muted-foreground">
                            {phase === 'read'
                                ? 'Czas na zapoznanie'
                                : 'Czas na odpowiedź'}
                        </p>
                        <p className="font-mono font-bold">
                            {formatClock(questionRemainingSeconds)}
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-muted h-2 overflow-hidden rounded-full">
                <div
                    className="bg-primary h-full transition-all"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
};
