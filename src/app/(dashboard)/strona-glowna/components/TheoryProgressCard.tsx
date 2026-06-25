import Link from 'next/link';

import { ArrowRight, BookOpen, CircleAlert, Target } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatNumber, formatPercent } from '@/lib/formatters/number';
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

    return (
        <div className="shadow-card hover:shadow-card-hover rounded-2xl border border-gray-200 bg-white p-6 transition-shadow duration-300">
            <div className="flex items-start justify-between">
                <div className="flex-1 space-y-3">
                    <IconText
                        icon={BookOpen}
                        showBackground
                        bgColor="blue"
                        textClassName="font-bold text-gray-600"
                        childrenAsText
                    >
                        Przygotowanie do egzaminu
                    </IconText>

                    <div className="space-y-1">
                        <h3 className="font-archivo text-xl font-bold text-gray-900">
                            Teoria
                        </h3>
                        <p className="text-sm text-gray-600">
                            {hasQuestions
                                ? `${formatNumber(questionsCompleted)} z ${formatNumber(totalQuestions)} pytań rozwiązanych`
                                : 'Brak zaimportowanych pytań dla domyślnej kategorii.'}
                        </p>
                    </div>

                    {hasQuestions && (
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="default" showIcon={false}>
                                <Target
                                    className="size-3 shrink-0 text-blue-600"
                                    aria-hidden="true"
                                />
                                Skuteczność {formatPercent(accuracy)}
                            </Badge>
                            <Badge
                                variant={
                                    mistakesCount > 0 ? 'warning' : 'success'
                                }
                                showIcon={false}
                            >
                                <CircleAlert
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                />
                                Błędy: {formatNumber(mistakesCount)}
                            </Badge>
                        </div>
                    )}

                    <Button className="group mt-2" asChild>
                        <Link href={theoryRoutes.dashboard.format()}>
                            Ucz się teorii
                            <ArrowRight
                                className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    );
};
