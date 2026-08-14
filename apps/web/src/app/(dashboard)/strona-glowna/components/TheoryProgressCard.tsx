import { BookOpen, CircleAlert, Target } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';
import { theoryRoutes } from '@/lib/routes';

import { HomeProgressCard } from './HomeProgressCard';

interface TheoryProgressCardProps {
    questionsCompleted: number;
    totalQuestions: number;
    accuracy: number;
    mistakesCount: number;
}

export const TheoryProgressCard = ({
    questionsCompleted,
    totalQuestions,
    accuracy,
    mistakesCount,
}: TheoryProgressCardProps) => {
    const hasQuestions = totalQuestions > 0;
    const percent = calculatePercent(questionsCompleted, totalQuestions);

    return (
        <HomeProgressCard
            icon={BookOpen}
            eyebrow="Przygotowanie do egzaminu"
            title="Teoria"
            actionLabel="Ucz się teorii"
            actionHref={theoryRoutes.dashboard.format()}
        >
            {hasQuestions ? (
                <>
                    <div className="mt-5 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-muted-foreground text-sm tabular-nums">
                                {formatNumber(questionsCompleted)} z{' '}
                                {formatNumber(totalQuestions)} pytań
                            </span>
                            <span className="font-heading text-info-text text-lg font-bold tabular-nums">
                                {formatPercent(percent)}
                            </span>
                        </div>
                        <Progress
                            value={percent}
                            aria-label={`Postęp teorii: ${formatPercent(percent)}`}
                        />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <Badge variant="default" showIcon={false}>
                            <Target
                                className="text-info-text size-3 shrink-0"
                                aria-hidden="true"
                            />
                            Skuteczność {formatPercent(accuracy)}
                        </Badge>
                        <Badge
                            variant={mistakesCount > 0 ? 'warning' : 'success'}
                            showIcon={false}
                        >
                            <CircleAlert
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                            Błędy: {formatNumber(mistakesCount)}
                        </Badge>
                    </div>
                </>
            ) : (
                <p className="text-muted-foreground mt-4 text-sm">
                    Brak zaimportowanych pytań dla domyślnej kategorii.
                </p>
            )}
        </HomeProgressCard>
    );
};
