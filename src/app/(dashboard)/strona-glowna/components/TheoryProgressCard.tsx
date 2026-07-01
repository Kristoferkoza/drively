import Link from 'next/link';

import { ArrowRight, BookOpen, CircleAlert, Target } from 'lucide-react';

import { SignTile } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';
import { theoryRoutes } from '@/lib/routes';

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
        <article className="shadow-card hover:shadow-card-hover bg-card border-border flex flex-col rounded-2xl border p-6 transition-shadow duration-300">
            <div className="flex items-start gap-4">
                <SignTile icon={BookOpen} variant="soft" size="sm" />
                <div className="min-w-0 flex-1">
                    <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                        Przygotowanie do egzaminu
                    </p>
                    <h2 className="font-archivo text-xl font-bold">Teoria</h2>
                </div>
            </div>

            {hasQuestions ? (
                <>
                    <div className="mt-5 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="text-muted-foreground text-sm">
                                {formatNumber(questionsCompleted)} z{' '}
                                {formatNumber(totalQuestions)} pytań
                            </span>
                            <span className="font-archivo text-info-text text-lg font-bold tabular-nums">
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

            <Button className="group mt-6 self-start" asChild>
                <Link href={theoryRoutes.dashboard.format()}>
                    Ucz się teorii
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </article>
    );
};
