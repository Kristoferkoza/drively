import { Target } from 'lucide-react';

import { BannerWrapper } from '@/components/BannerWrapper';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    clampPercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';

interface ProgressCardProps {
    totalDone: number;
    totalQuestions: number;
    accuracy: number;
}

export const ProgressCard = ({
    totalDone,
    totalQuestions,
    accuracy,
}: ProgressCardProps) => {
    const safeTotalDone = Math.max(0, totalDone);
    const safeTotalQuestions = Math.max(0, totalQuestions);
    const safeAccuracy = clampPercent(accuracy);
    const overallProgress = calculatePercent(safeTotalDone, safeTotalQuestions);

    const remainingQuestions = Math.max(0, safeTotalQuestions - safeTotalDone);

    return (
        <BannerWrapper>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <p className="text-primary-foreground/80 text-xs font-bold tracking-[0.18em] uppercase">
                        Globalny postęp nauki
                    </p>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-archivo text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                            {formatNumber(safeTotalDone)}
                        </span>

                        <span className="text-primary-foreground/70 text-sm sm:text-lg">
                            / {formatNumber(safeTotalQuestions)} pytań
                        </span>
                    </div>
                </div>

                <div className="self-start sm:text-right">
                    <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm sm:text-sm">
                        <Target className="size-3.5 shrink-0 sm:size-4" />
                        <span className="tabular-nums">
                            {formatPercent(safeAccuracy)} skuteczność
                        </span>
                    </div>
                </div>
            </div>

            <Progress
                value={overallProgress}
                aria-label={`Postęp nauki teorii: ${formatPercent(overallProgress)}`}
                className="h-2 bg-white/20 [&>div]:bg-white"
            />

            <div className="text-primary-foreground/80 flex items-center justify-between gap-1 text-xs">
                <span className="tabular-nums">
                    {formatPercent(overallProgress)} ukończone
                </span>

                <span className="tabular-nums">
                    Jeszcze {formatNumber(remainingQuestions)} do mistrzostwa
                </span>
            </div>
        </BannerWrapper>
    );
};
