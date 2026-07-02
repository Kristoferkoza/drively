import type { LucideIcon } from 'lucide-react';
import {
    AlertTriangle,
    BookOpenCheck,
    CheckCircle2,
    Clock3,
    Timer,
} from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import type {
    ExamQuestionPhase,
    ExamScope,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { clampPercent, formatPercent } from '@/lib/formatters/number';
import { safeGet } from '@/utils/safeGet';

import { formatClock } from '../lib/utils';
import { TimerCard } from './TimerCard';

interface ExamSessionHeaderProps {
    questionNumber: number;
    totalQuestions: number;
    scope: ExamScope;
    points: number;
    phase: ExamQuestionPhase;
    globalRemainingSeconds: number;
    phaseRemainingSeconds: number;
    progress: number;
}

interface PhaseConfig {
    label: string;
    description: string;
    timerLabel: string;
    timerDescription: string;
    icon: LucideIcon;
    badgeVariant: BadgeVariant;
}

const expiredPhaseConfig: PhaseConfig = {
    label: 'Czas minął',
    description: 'Przechodzenie do kolejnego pytania',
    timerLabel: 'Czas minął',
    timerDescription: 'Odpowiedź zostanie pominięta',
    icon: AlertTriangle,
    badgeVariant: 'destructive',
};

const phaseConfig = {
    read: {
        label: 'Zapoznanie z pytaniem',
        description: 'Odpowiedzi odblokują się za chwilę',
        timerLabel: 'Zapoznanie',
        timerDescription: 'Czas do odblokowania odpowiedzi',
        icon: BookOpenCheck,
        badgeVariant: 'warning',
    },
    answer: {
        label: 'Wybierz odpowiedź',
        description: 'Możesz już zaznaczyć odpowiedź',
        timerLabel: 'Odpowiedź',
        timerDescription: 'Czas na to pytanie',
        icon: CheckCircle2,
        badgeVariant: 'pending',
    },
    expired: expiredPhaseConfig,
} satisfies Record<ExamQuestionPhase, PhaseConfig>;

const getScopeLabel = (scope: ExamScope) =>
    scope === 'basic' ? 'Wiedza podstawowa' : 'Wiedza specjalistyczna';

export const ExamSessionHeader = ({
    questionNumber,
    totalQuestions,
    scope,
    points,
    phase,
    globalRemainingSeconds,
    phaseRemainingSeconds,
    progress,
}: ExamSessionHeaderProps) => {
    const currentPhase = safeGet(phaseConfig, phase) ?? expiredPhaseConfig;

    const safeProgress = clampPercent(progress);
    const roundedProgress = Math.round(safeProgress);

    const isGlobalTimeLow = globalRemainingSeconds <= 60;
    const isQuestionTimeLow = phase === 'expired' || phaseRemainingSeconds <= 5;

    const questionTimerVariant = isQuestionTimeLow
        ? 'danger'
        : phase === 'read'
          ? 'warning'
          : 'active';

    return (
        <Card className="rounded-lg shadow-sm">
            <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge showIcon={false}>
                                Pytanie {questionNumber} / {totalQuestions}
                            </Badge>

                            <Badge
                                variant={currentPhase.badgeVariant}
                                icon={currentPhase.icon}
                            >
                                {currentPhase.label}
                            </Badge>

                            <Badge variant="primary" showIcon={false}>
                                {points} pkt
                            </Badge>
                        </div>

                        <div className="space-y-1">
                            <h2 className="text-xl font-bold">
                                {getScopeLabel(scope)}
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                {currentPhase.description}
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
                            value={formatClock(phaseRemainingSeconds)}
                            description={currentPhase.timerDescription}
                            variant={questionTimerVariant}
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-sm font-bold">
                        <span>Postęp egzaminu</span>
                        <span className="tabular-nums">
                            {formatPercent(roundedProgress)}
                        </span>
                    </div>

                    <Progress
                        value={safeProgress}
                        aria-label={`Postęp egzaminu: ${formatPercent(roundedProgress)}`}
                        className="h-2.5"
                    />
                </div>
            </CardContent>
        </Card>
    );
};
