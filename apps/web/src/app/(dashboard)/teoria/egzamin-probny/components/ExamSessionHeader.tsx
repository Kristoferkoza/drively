import { Clock3, Timer } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type { ExamQuestionPhase } from '@/app/(dashboard)/teoria/lib/exam-session-clock';
import type { ExamScope } from '@/app/(dashboard)/teoria/lib/schemas';
import { safeGet } from '@/utils/safe-get';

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
}

interface PhaseConfig {
    timerLabel: string;
    message: string;
}

const expiredPhaseConfig: PhaseConfig = {
    timerLabel: 'Czas minął',
    message: 'Odpowiedź zostanie pominięta.',
};

// One clock and one sentence per phase: on a phone the question sits right under them.
const phaseConfig = {
    read: {
        timerLabel: 'Zapoznanie',
        message: 'Odpowiedzi odblokują się po odliczeniu.',
    },
    answer: {
        timerLabel: 'Odpowiedź',
        message: 'Możesz już zaznaczyć odpowiedź.',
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
}: ExamSessionHeaderProps) => {
    const currentPhase = safeGet(phaseConfig, phase) ?? expiredPhaseConfig;

    const isGlobalTimeLow = globalRemainingSeconds <= 60;
    const isQuestionTimeLow = phase === 'expired' || phaseRemainingSeconds <= 5;

    const questionTimerVariant = isQuestionTimeLow
        ? 'danger'
        : phase === 'read'
          ? 'warning'
          : 'active';

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <Badge showIcon={false}>
                    Pytanie {questionNumber} / {totalQuestions}
                </Badge>
                <Badge variant="primary" showIcon={false}>
                    {points} pkt
                </Badge>
                <Badge showIcon={false}>{getScopeLabel(scope)}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                <TimerCard
                    icon={Timer}
                    label="Egzamin"
                    value={formatClock(globalRemainingSeconds)}
                    variant={isGlobalTimeLow ? 'danger' : 'default'}
                />
                <TimerCard
                    icon={Clock3}
                    label={currentPhase.timerLabel}
                    value={formatClock(phaseRemainingSeconds)}
                    variant={questionTimerVariant}
                />
            </div>

            <p className="text-muted-foreground text-sm" aria-live="polite">
                {currentPhase.message}
            </p>
        </div>
    );
};
