import type { LucideIcon } from 'lucide-react';
import {
    AlertTriangle,
    BookOpenCheck,
    CheckCircle2,
    Clock3,
    Timer,
} from 'lucide-react';

import type {
    MockExamQuestionPhase,
    MockExamScope,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

import { formatClock } from '../lib/utils';
import { TimerCard } from './TimerCard';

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

interface PhaseConfig {
    label: string;
    description: string;
    timerLabel: string;
    timerDescription: string;
    icon: LucideIcon;
    className: string;
}

const expiredPhaseConfig: PhaseConfig = {
    label: 'Czas minął',
    description: 'Przechodzenie do kolejnego pytania',
    timerLabel: 'Czas minął',
    timerDescription: 'Odpowiedź zostanie pominięta',
    icon: AlertTriangle,
    className: 'border-red-100 bg-red-100 text-red-600',
};

const phaseConfig = {
    read: {
        label: 'Zapoznanie z pytaniem',
        description: 'Odpowiedzi odblokują się za chwilę',
        timerLabel: 'Zapoznanie',
        timerDescription: 'Czas do odblokowania odpowiedzi',
        icon: BookOpenCheck,
        className: 'border-yellow-300 bg-yellow-100 text-gray-900',
    },
    answer: {
        label: 'Wybierz odpowiedź',
        description: 'Możesz już zaznaczyć odpowiedź',
        timerLabel: 'Odpowiedź',
        timerDescription: 'Czas na to pytanie',
        icon: CheckCircle2,
        className: 'border-blue-100 bg-blue-100 text-primary',
    },
    expired: expiredPhaseConfig,
} satisfies Record<MockExamQuestionPhase, PhaseConfig>;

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
    const currentPhase = safeGet(phaseConfig, phase) ?? expiredPhaseConfig;
    const PhaseIcon = currentPhase.icon;

    const safeProgress = Math.min(100, Math.max(0, progress));
    const roundedProgress = Math.round(safeProgress);

    const scopeLabel =
        scope === 'basic' ? 'Wiedza podstawowa' : 'Wiedza specjalistyczna';

    const isGlobalTimeLow = globalRemainingSeconds <= 60;
    const isQuestionTimeLow =
        phase === 'expired' || questionRemainingSeconds <= 5;

    const questionTimerVariant = isQuestionTimeLow
        ? 'danger'
        : phase === 'read'
          ? 'warning'
          : 'active';

    return (
        <div className="bg-card border-border space-y-5 rounded-xl border p-4 shadow-sm sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[1fr_420px] lg:items-start">
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-muted text-muted-foreground rounded-md px-2.5 py-1 text-xs font-bold">
                            Pytanie {questionNumber} / {totalQuestions}
                        </span>

                        <span
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold',
                                currentPhase.className,
                            )}
                        >
                            <PhaseIcon className="size-4 shrink-0" />
                            {currentPhase.label}
                        </span>
                    </div>

                    <div>
                        <h2 className="text-xl font-bold">{scopeLabel}</h2>

                        <p className="text-muted-foreground mt-1 text-sm">
                            {points} pkt · {currentPhase.description}
                        </p>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TimerCard
                        icon={Timer}
                        label="Egzamin"
                        value={formatClock(globalRemainingSeconds)}
                        description="Pozostały czas testu"
                        variant={isGlobalTimeLow ? 'danger' : 'default'}
                    />

                    <TimerCard
                        icon={Clock3}
                        label={currentPhase.timerLabel}
                        value={formatClock(questionRemainingSeconds)}
                        description={currentPhase.timerDescription}
                        variant={questionTimerVariant}
                    />
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted-foreground font-bold">
                        Postęp egzaminu
                    </span>

                    <span className="font-bold">{roundedProgress}%</span>
                </div>

                <div
                    className="bg-muted h-2.5 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={roundedProgress}
                >
                    <div
                        className="bg-primary h-full rounded-full transition-all duration-300"
                        style={{ width: `${safeProgress}%` }}
                    />
                </div>
            </div>
        </div>
    );
};
