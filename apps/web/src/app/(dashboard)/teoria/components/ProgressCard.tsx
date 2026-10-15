import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    clampPercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';
import { theoryExamFacts } from '@/lib/theory-exam-facts';

interface ProgressCardProps {
    totalDone: number;
    totalQuestions: number;
    accuracy: number;
}

// The single marked card of the view, so emphasis comes from the marker and the
// size of the figure instead of a coloured slab.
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
        <Card marker>
            <CardContent className="space-y-3 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <p className="font-heading text-label text-muted-foreground uppercase">
                            Globalny postęp nauki
                        </p>

                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="font-heading text-3xl font-bold tracking-tight tabular-nums">
                                {formatNumber(safeTotalDone)}
                            </span>

                            <span className="text-muted-foreground text-sm">
                                / {formatNumber(safeTotalQuestions)} pytań
                            </span>
                        </div>
                    </div>

                    <div className="self-start sm:text-right">
                        <p className="font-heading text-label text-muted-foreground uppercase">
                            Skuteczność
                        </p>
                        <p className="font-heading text-xl font-bold tabular-nums">
                            {formatPercent(safeAccuracy)}
                        </p>
                        <p className="text-muted-foreground max-w-60 text-xs">
                            Odsetek rozwiązanych pytań, na które ostatnia
                            odpowiedź jest dobra.
                        </p>
                    </div>
                </div>

                <Progress
                    value={overallProgress}
                    aria-label={`Postęp nauki teorii: ${formatPercent(overallProgress)}`}
                />

                <div className="text-muted-foreground flex items-center justify-between gap-1 text-xs">
                    <span className="tabular-nums">
                        {formatPercent(overallProgress)} ukończone
                    </span>

                    <span className="tabular-nums">
                        Jeszcze {formatNumber(remainingQuestions)} do
                        mistrzostwa
                    </span>
                </div>

                <p className="text-muted-foreground text-xs">
                    Mistrzostwo to dobra ostatnia odpowiedź na każde pytanie, a
                    egzamin zdaje się od {theoryExamFacts.passScore} z{' '}
                    {theoryExamFacts.maxScore} pkt.
                </p>
            </CardContent>
        </Card>
    );
};
