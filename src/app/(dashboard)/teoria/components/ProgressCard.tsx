import { Target } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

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
    const safeAccuracy = Math.min(100, Math.max(0, accuracy));

    const overallProgress =
        safeTotalQuestions > 0
            ? Math.min(
                  100,
                  Math.round((safeTotalDone / safeTotalQuestions) * 100),
              )
            : 0;

    const remainingQuestions = Math.max(0, safeTotalQuestions - safeTotalDone);

    return (
        <Card className="from-primary to-primary/80 text-primary-foreground relative overflow-hidden border-0 rounded-lg bg-linear-to-br">
            <div className="absolute -top-8 -right-8 size-40 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -right-4 -bottom-12 size-32 rounded-full bg-white/5 blur-xl" />

            <CardContent className="relative space-y-4 p-4 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <p className="text-primary-foreground/80 text-sm">
                            Globalny postęp nauki
                        </p>

                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="text-3xl font-bold tabular-nums sm:text-4xl">
                                {safeTotalDone.toLocaleString('pl-PL')}
                            </span>

                            <span className="text-primary-foreground/70 text-sm sm:text-lg">
                                / {safeTotalQuestions.toLocaleString('pl-PL')}{' '}
                                pytań
                            </span>
                        </div>
                    </div>

                    <div className="self-start sm:text-right">
                        <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm sm:text-sm">
                            <Target className="size-3.5 sm:size-4" />
                            <span className="tabular-nums">
                                {safeAccuracy}% skuteczność
                            </span>
                        </div>
                    </div>
                </div>

                <Progress
                    value={overallProgress}
                    className="h-2 bg-white/20 [&>div]:bg-white"
                />

                <div className="text-primary-foreground/80 flex items-center justify-between gap-1 text-xs">
                    <span className="tabular-nums">
                        {overallProgress}% ukończone
                    </span>

                    <span className="tabular-nums">
                        Jeszcze {remainingQuestions.toLocaleString('pl-PL')} do
                        mistrzostwa
                    </span>
                </div>
            </CardContent>
        </Card>
    );
};
